/**
 * Mock-only API route for `POST /api/auth/login-by-password`.
 * 仅用于前端联调；上线前需替换为真实后端实现，**不要在生产环境直接保留此路由**。
 */
import * as z from 'zod';
import type { LoginByPasswordResponse } from '@/types/auth';
import { isValidPhone } from '@/validations/auth';
import {
  MOCK_PHONE,
  buildMockSession,
  getPasswordFailureCount,
  incrementPasswordFailure,
  makeFailure,
  makeSuccess,
  readJsonBody,
  resetPasswordFailure,
  simulateLatency,
} from '../_mock';

const ACCEPTED_PASSWORD = 'shiyou123';
const CAPTCHA_TRIGGER_THRESHOLD = 3;

const RequestBody = z.object({
  phone: z.string().optional(),
  password: z.string().optional(),
  captchaToken: z.string().optional(),
});

export async function POST(request: Request): Promise<Response> {
  const raw = await readJsonBody(request);
  const parsed = RequestBody.safeParse(raw);
  const phone = parsed.success ? (parsed.data.phone ?? '').trim() : '';
  const password = parsed.success ? (parsed.data.password ?? '') : '';
  const captchaToken = parsed.success ? (parsed.data.captchaToken ?? '').trim() : '';

  await simulateLatency();

  if (!isValidPhone(phone)) {
    return Response.json(makeFailure({ code: 'phone_invalid', message: '请输入正确的手机号' }));
  }

  if (password.length === 0) {
    return Response.json(
      makeFailure({
        code: 'credentials_invalid',
        message: '手机号或密码不正确',
      }),
    );
  }

  if (phone === MOCK_PHONE.banned) {
    return Response.json(
      makeFailure({
        code: 'account_banned',
        message: '该账号已被封禁',
        bannedReason: '违反社区规范',
        bannedUntil: '2026-12-31',
      }),
    );
  }

  const failureCount = getPasswordFailureCount(phone);
  const requiresCaptcha =
    phone === MOCK_PHONE.passwordCaptchaRequired &&
    failureCount >= CAPTCHA_TRIGGER_THRESHOLD &&
    captchaToken.length === 0;

  if (requiresCaptcha) {
    return Response.json(
      makeFailure({
        code: 'captcha_required',
        message: '请先完成人机验证',
      }),
    );
  }

  if (password !== ACCEPTED_PASSWORD) {
    incrementPasswordFailure(phone);
    return Response.json(
      makeFailure({
        code: 'credentials_invalid',
        message: '手机号或密码不正确',
      }),
    );
  }

  resetPasswordFailure(phone);
  const session = buildMockSession(phone, false);
  const response: LoginByPasswordResponse = { session };
  return Response.json(makeSuccess(response));
}
