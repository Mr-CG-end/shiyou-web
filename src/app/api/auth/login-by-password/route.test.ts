import { describe, expect, it, vi } from 'vitest';
import { MOCK_PHONE } from '../_mock';
import { POST } from './route';

vi.mock('node:timers/promises', () => ({
  setTimeout: async () => {
    await Promise.resolve();
  },
}));

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/auth/login-by-password', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

async function readResult(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('password login mock route captcha flow', () => {
  it('requires captcha after repeated password failures for the captcha mock phone', async () => {
    for (let index = 0; index < 3; index += 1) {
      await POST(
        makeRequest({
          phone: MOCK_PHONE.passwordCaptchaRequired,
          password: 'wrong-password',
        }),
      );
    }

    const response = await POST(
      makeRequest({
        phone: MOCK_PHONE.passwordCaptchaRequired,
        password: 'wrong-password',
      }),
    );
    const result = await readResult(response);

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'captcha_required',
        message: '请先完成人机验证',
      },
    });
  });

  it('allows password login after captcha token is supplied', async () => {
    const response = await POST(
      makeRequest({
        phone: MOCK_PHONE.passwordCaptchaRequired,
        password: 'shiyou123',
        captchaToken: 'mock.captcha.ok',
      }),
    );
    const result = await readResult(response);

    expect(result).toMatchObject({
      ok: true,
      data: {
        session: {
          user: { phone: MOCK_PHONE.passwordCaptchaRequired },
        },
      },
    });
  });
});
