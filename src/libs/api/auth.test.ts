import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loginByCode,
  loginByPassword,
  refreshAuthToken,
  requestCaptchaChallenge,
  sendVerificationCode,
  verifyCaptchaChallenge,
} from './auth';

vi.mock('@/libs/auth/device', () => ({
  getAuthDeviceId: () => 'pc_test_device',
}));

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function fetchCallAt(index: number): Parameters<typeof fetch> {
  const call = fetchMock.mock.calls.at(index);
  if (!call) {
    throw new Error(`Missing fetch call at index ${index}`);
  }
  return call;
}

function requestUrlAt(index: number): unknown {
  return fetchCallAt(index)[0];
}

function requestPathAt(index: number): string {
  const input = requestUrlAt(index);
  const url = input instanceof URL ? input.toString() : String(input);
  return /^[a-z][a-z\d+\-.]*:\/\//i.test(url) ? new URL(url).pathname : url;
}

function requestInitAt(index: number): RequestInit {
  return fetchCallAt(index)[1] ?? {};
}

function jsonBodyAt(index: number): unknown {
  const { body } = requestInitAt(index);
  if (typeof body !== 'string') {
    throw new TypeError('Expected fetch body to be a JSON string');
  }
  const parsed: unknown = JSON.parse(body);
  return parsed;
}

function lastJsonBody(): unknown {
  return jsonBodyAt(fetchMock.mock.calls.length - 1);
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('auth API backend contract adapter', () => {
  it('posts phone-code login to login_sms with the frontend device_id', async () => {
    fetchMock.mockResolvedValue(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          AccessToken: 'mock.access.000000',
          AccessTokenExpire: 900_000_000_000,
        },
      }),
    );

    const result = await loginByCode({ phone: '13800000000', code: '123456' });

    expect(requestPathAt(0)).toBe('/api/v1/auth/login_sms');
    expect(requestInitAt(0)).toEqual(
      expect.objectContaining({
        credentials: 'include',
        method: 'POST',
      }),
    );
    expect(lastJsonBody()).toEqual({
      phone: '13800000000',
      code: '123456',
      device_id: 'pc_test_device',
    });
    expect(result).toEqual({
      ok: true,
      data: {
        session: {
          token: 'mock.access.000000',
          accessTokenExpire: 900_000_000_000,
          issuedAt: expect.any(Number),
        },
        isNewUser: false,
      },
    });
  });

  it('posts password login to login_password without the old captcha_token body field', async () => {
    fetchMock.mockResolvedValue(
      backendResponse({
        code: 2102,
        message: '手机号或密码错误',
        data: null,
      }),
    );

    const result = await loginByPassword({
      phone: '13800000000',
      password: 'wrong-password',
      captchaToken: 'client-side-verified-marker',
    });

    expect(requestPathAt(0)).toBe('/api/v1/auth/login_password');
    expect(lastJsonBody()).toEqual({
      phone: '13800000000',
      password: 'wrong-password',
      device_id: 'pc_test_device',
    });
    expect(result).toEqual({
      ok: false,
      error: {
        code: 'credentials_invalid',
        message: '手机号或密码错误',
      },
    });
  });

  it('maps real send-code, graph-captcha, validator, and refresh endpoints', async () => {
    fetchMock
      .mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: null,
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: {
            id: 'mock.captcha.1',
            thumb_width: 84,
            thumb_height: 42,
            thumb_x: 212,
            thumb_y: 61,
            image: 'data:image/png;base64,mock',
            thumb: 'data:image/png;base64,thumb',
          },
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: 'mock.captcha_token.1',
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: { AccessToken: 'mock.access.refreshed.1', AccessTokenExpire: 900_000_000_000 },
        }),
      );

    await expect(sendVerificationCode({ phone: '13800000004' })).resolves.toEqual({
      ok: true,
      data: { cooldownSeconds: 60 },
    });
    expect(requestPathAt(0)).toBe('/api/v1/sms_captcha');
    expect(jsonBodyAt(0)).toEqual({
      phone: '13800000004',
      scene: 'login_sms',
      device_id: 'pc_test_device',
    });

    await expect(requestCaptchaChallenge({ scene: 'login_sms' })).resolves.toEqual({
      ok: true,
      data: {
        captchaId: 'mock.captcha.1',
        scene: 'login_sms',
        imageUrl: 'data:image/png;base64,mock',
        thumbUrl: 'data:image/png;base64,thumb',
        thumbWidth: 84,
        thumbHeight: 42,
        thumbX: 212,
        thumbY: 61,
      },
    });
    expect(requestPathAt(1)).toBe('/api/v1/graph_captcha');
    expect(jsonBodyAt(1)).toEqual({
      scene: 'login_sms',
      device_id: 'pc_test_device',
    });

    await expect(
      verifyCaptchaChallenge({
        captchaId: 'mock.captcha.1',
        scene: 'login_sms',
        x: 212,
        y: 61,
      }),
    ).resolves.toEqual({
      ok: true,
      data: {
        captchaToken: 'mock.captcha_token.1',
      },
    });
    expect(requestPathAt(2)).toBe('/api/v1/graph_captcha/validator');
    expect(jsonBodyAt(2)).toEqual({
      id: 'mock.captcha.1',
      x: 212,
      y: 61,
      scene: 'login_sms',
      device_id: 'pc_test_device',
    });

    await expect(refreshAuthToken({ token: 'cookie-managed-refresh-token' })).resolves.toEqual({
      ok: true,
      data: {
        token: 'mock.access.refreshed.1',
        accessTokenExpire: 900_000_000_000,
      },
    });
    expect(requestPathAt(3)).toBe('/api/v1/auth/refresh');
    expect(jsonBodyAt(3)).toEqual({});
  });

  it('maps real backend auth error codes used by the login form states', async () => {
    fetchMock
      .mockResolvedValueOnce(
        backendResponse({
          code: 2002,
          message: '请先完成人机验证',
          data: null,
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 2005,
          message: '验证码错误或已过期',
          data: null,
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 2001,
          message: '图形化验证码校验失败',
          data: null,
        }),
      )
      .mockResolvedValueOnce(
        backendResponse({
          code: 2102,
          message: '手机号或密码错误',
          data: null,
        }),
      );

    await expect(sendVerificationCode({ phone: '13800000005' })).resolves.toEqual({
      ok: false,
      error: {
        code: 'captcha_required',
        message: '请先完成人机验证',
      },
    });
    await expect(loginByCode({ phone: '13800000006', code: '123456' })).resolves.toEqual({
      ok: false,
      error: {
        code: 'code_invalid',
        message: '验证码错误或已过期',
      },
    });
    await expect(
      verifyCaptchaChallenge({
        captchaId: 'mock.captcha.1',
        scene: 'login_sms',
        x: 1,
        y: 1,
      }),
    ).resolves.toEqual({
      ok: false,
      error: {
        code: 'captcha_invalid',
        message: '图形化验证码校验失败',
      },
    });
    await expect(
      loginByPassword({
        phone: '13800000007',
        password: 'shiyou123',
      }),
    ).resolves.toEqual({
      ok: false,
      error: {
        code: 'credentials_invalid',
        message: '手机号或密码错误',
      },
    });
  });
});
