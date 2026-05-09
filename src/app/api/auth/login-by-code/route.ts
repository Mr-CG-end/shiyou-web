/**
 * Mock-only API route for `POST /api/auth/login-by-code`.
 * 仅用于前端联调；上线前需替换为真实后端实现，**不要在生产环境直接保留此路由**。
 */
import * as z from 'zod';
import type { LoginByCodeResponse } from '@/types/auth';
import { isValidCode, isValidPhone } from '@/validations/auth';
import {
  MOCK_PHONE,
  buildMockSession,
  isAcceptedCode,
  makeFailure,
  makeSuccess,
  readJsonBody,
  simulateLatency,
} from '../_mock';

const RequestBody = z.object({
  phone: z.string().optional(),
  code: z.string().optional(),
});

export async function POST(request: Request): Promise<Response> {
  const raw = await readJsonBody(request);
  const parsed = RequestBody.safeParse(raw);
  const phone = parsed.success ? (parsed.data.phone ?? '').trim() : '';
  const code = parsed.success ? (parsed.data.code ?? '').trim() : '';

  await simulateLatency();

  if (!isValidPhone(phone)) {
    return Response.json(makeFailure({ code: 'phone_invalid', message: '请输入正确的手机号' }));
  }

  if (!isValidCode(code)) {
    return Response.json(makeFailure({ code: 'code_invalid', message: '请输入 6 位数字验证码' }));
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

  if (phone === MOCK_PHONE.expiredCode) {
    return Response.json(
      makeFailure({
        code: 'code_expired',
        message: '验证码已过期，请重新获取',
      }),
    );
  }

  if (!isAcceptedCode(code)) {
    return Response.json(
      makeFailure({
        code: 'code_invalid',
        message: '验证码不正确，请重新输入',
      }),
    );
  }

  const isNewUser = phone === MOCK_PHONE.successNewUser;
  const session = buildMockSession(phone, isNewUser);
  const response: LoginByCodeResponse = { session, isNewUser };
  return Response.json(makeSuccess(response));
}
