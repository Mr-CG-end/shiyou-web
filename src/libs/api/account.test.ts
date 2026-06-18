import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  bindEmail,
  changePassword,
  changePhone,
  getAccountInfo,
  logout,
  sendEmailCode,
  sendSmsCode,
  verifyEmailCode,
  verifySmsCode,
} from './account';

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function requestJsonBodyAt(callIndex = 0): Record<string, unknown> {
  const body = fetchMock.mock.calls[callIndex]?.[1]?.body;
  if (typeof body !== 'string') {
    throw new TypeError('expected fetch body to be a JSON string');
  }
  const parsed: unknown = JSON.parse(body);
  if (!isRecord(parsed)) {
    throw new TypeError('expected fetch body to be a JSON object');
  }
  return parsed;
}

const clearSessionMock = vi.fn();
vi.mock('@/libs/auth/session', () => ({
  clearSession: (options?: unknown) => {
    clearSessionMock(options);
  },
  getSession: () => null,
  restoreSession: async () => {
    const session = await Promise.resolve(null);
    return session;
  },
}));

beforeEach(() => {
  fetchMock.mockReset();
  clearSessionMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('account adapter', () => {
  it('gets and maps account info', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { phone: '13800000001', email: '', has_password: true },
      }),
    );

    const result = await getAccountInfo();

    expect(requestUrlAt().pathname).toBe('/api/v1/users/account_info');
    expect(result).toEqual({
      ok: true,
      data: { phone: '13800000001', email: '', hasPassword: true },
    });
  });

  it('maps malformed account info to network_error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { phone: 1 } }),
    );

    const result = await getAccountInfo();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });

  it('logs out and clears the local session even when backend succeeds', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await logout();

    expect(requestUrlAt().pathname).toBe('/api/v1/auth/logout');
    expect(clearSessionMock).toHaveBeenCalledWith({ preventRestore: true });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('clears the local session even when logout request fails', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await logout();

    expect(clearSessionMock).toHaveBeenCalledWith({ preventRestore: true });
    expect(result.ok).toBe(false);
  });

  it('sends sms code with scene and device id', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { cooldown_seconds: 60 } }),
    );

    const result = await sendSmsCode('13800000001', 'reset_pwd');

    const body = requestJsonBodyAt();
    expect(requestUrlAt().pathname).toBe('/api/v1/sms_captcha');
    expect(body).toMatchObject({ phone: '13800000001', scene: 'reset_pwd' });
    expect(typeof body.device_id).toBe('string');
    expect(result).toEqual({ ok: true, data: { cooldownSeconds: 60 } });
  });

  it('verifies sms code and surfaces backend error message', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 2005, message: '短信验证码错误或已过期', data: null }),
    );

    const result = await verifySmsCode('13800000001', '000000', 'reset_pwd');

    expect(requestUrlAt().pathname).toBe('/api/v1/sms_captcha/verify');
    expect(result).toEqual({
      ok: false,
      error: { code: 'unknown', message: '短信验证码错误或已过期' },
    });
  });

  it('sends email code reading retry_after as cooldown', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { retry_after: 60 } }),
    );

    const result = await sendEmailCode('abc@qq.com', 'bind_email');

    expect(requestUrlAt().pathname).toBe('/api/v1/email_captcha/send');
    expect(requestJsonBodyAt()).toEqual({ email: 'abc@qq.com', scene: 'bind_email' });
    expect(result).toEqual({ ok: true, data: { cooldownSeconds: 60 } });
  });

  it('supports the find-phone email verification scene', () => {
    expectTypeOf<Parameters<typeof sendEmailCode>[1]>().toEqualTypeOf<
      'reset_pwd' | 'bind_email' | 'find_phone'
    >();
  });

  it('verifies email code', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await verifyEmailCode('abc@qq.com', '123456', 'reset_pwd');

    expect(requestUrlAt().pathname).toBe('/api/v1/email_captcha/verify');
    expect(result).toEqual({ ok: true, data: true });
  });

  it('verifies find-phone email code with the auth scene', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await verifyEmailCode('abc@qq.com', '075599', 'find_phone');

    expect(requestUrlAt().pathname).toBe('/api/v1/email_captcha/verify');
    expect(requestJsonBodyAt()).toEqual({
      email: 'abc@qq.com',
      code: '075599',
      scene: 'find_phone',
    });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('changes password sending the chosen channel only', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await changePassword({
      newPassword: 'abc123',
      confirmPassword: 'abc123',
      phone: '13800000001',
    });

    const body = requestJsonBodyAt();
    expect(requestUrlAt().pathname).toBe('/api/v1/users/change_password');
    expect(body).toEqual({
      new_password: 'abc123',
      confirm_password: 'abc123',
      phone: '13800000001',
    });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('changes phone with old/new/code', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await changePhone({
      oldPhone: '13800000001',
      newPhone: '13712345678',
      newCode: '123456',
    });

    const body = requestJsonBodyAt();
    expect(requestUrlAt().pathname).toBe('/api/v1/users/change_phone');
    expect(body).toEqual({
      old_phone: '13800000001',
      new_phone: '13712345678',
      new_code: '123456',
    });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('binds email omitting old_email when first binding', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    await bindEmail({ email: 'new@qq.com', code: '123456' });

    const body = requestJsonBodyAt();
    expect(requestUrlAt().pathname).toBe('/api/v1/users/bind_email');
    expect(body).toEqual({ email: 'new@qq.com', code: '123456' });
    expect('old_email' in body).toBe(false);
  });
});
