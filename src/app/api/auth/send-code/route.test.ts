import { describe, expect, it, vi } from 'vitest';
import { MOCK_PHONE } from '../_mock';
import { POST } from './route';

vi.mock('node:timers/promises', () => ({
  setTimeout: async () => {
    await Promise.resolve();
  },
}));

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/auth/send-code', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

async function readResult(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('send-code mock route captcha flow', () => {
  it('requires captcha before sending a code for the captcha mock phone', async () => {
    const response = await POST(makeRequest({ phone: MOCK_PHONE.codeCaptchaRequired }));
    const result = await readResult(response);

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'captcha_required',
        message: '请先完成人机验证',
      },
    });
  });

  it('sends a code after captcha token is supplied for the captcha mock phone', async () => {
    const response = await POST(
      makeRequest({
        phone: MOCK_PHONE.codeCaptchaRequired,
        captchaToken: 'mock.captcha.ok',
      }),
    );
    const result = await readResult(response);

    expect(result).toEqual({
      ok: true,
      data: { cooldownSeconds: 60 },
    });
  });
});
