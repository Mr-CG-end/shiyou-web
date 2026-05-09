/**
 * Mock-only API route for `POST /api/auth/send-code`.
 * 仅用于前端联调；上线前需替换为真实后端实现，**不要在生产环境直接保留此路由**。
 */
import * as z from 'zod';
import type { SendCodeResponse } from '@/types/auth';
import { isValidPhone } from '@/validations/auth';
import { MOCK_PHONE, makeFailure, makeSuccess, readJsonBody, simulateLatency } from '../_mock';

const RequestBody = z.object({
  phone: z.string().optional(),
  captchaToken: z.string().optional(),
});

export async function POST(request: Request): Promise<Response> {
  const raw = await readJsonBody(request);
  const parsed = RequestBody.safeParse(raw);
  const phone = parsed.success ? (parsed.data.phone ?? '').trim() : '';
  const captchaToken = parsed.success ? (parsed.data.captchaToken ?? '').trim() : '';

  await simulateLatency();

  if (!isValidPhone(phone)) {
    return Response.json(makeFailure({ code: 'phone_invalid', message: '请输入正确的手机号' }));
  }

  if (phone === MOCK_PHONE.banned) {
    return Response.json(
      makeFailure({
        code: 'account_banned',
        message: '该账号已被封禁，无法发送验证码',
        bannedReason: '违反社区规范',
        bannedUntil: '2026-12-31',
      }),
    );
  }

  if (phone === MOCK_PHONE.codeCaptchaRequired) {
    if (captchaToken.length === 0) {
      return Response.json(
        makeFailure({
          code: 'captcha_required',
          message: '请先完成人机验证',
        }),
      );
    }
    const response: SendCodeResponse = { cooldownSeconds: 60 };
    return Response.json(makeSuccess(response));
  }

  // Simulate occasional rate-limiting (1 in 20 calls).
  if (Math.random() < 0.05) {
    return Response.json(
      makeFailure({ code: 'rate_limited', message: '操作过于频繁，请稍后再试' }),
    );
  }

  const response: SendCodeResponse = { cooldownSeconds: 60 };
  return Response.json(makeSuccess(response));
}
