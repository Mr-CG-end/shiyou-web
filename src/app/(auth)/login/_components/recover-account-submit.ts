import type { AuthApiResult, ChangePhoneByEmailRequest } from '@/types/auth';

type VerifyEmailCode = (
  email: string,
  code: string,
  scene: 'find_phone',
) => Promise<AuthApiResult<true>>;

type ChangePhoneByEmail = (payload: ChangePhoneByEmailRequest) => Promise<AuthApiResult<true>>;

export async function submitRecoverAccountStep1(
  email: string,
  code: string,
  verifyEmailCode: VerifyEmailCode,
): Promise<AuthApiResult<true>> {
  const result = await verifyEmailCode(email.trim(), code, 'find_phone');
  return result;
}

export async function submitRecoverAccountStep2(
  payload: ChangePhoneByEmailRequest,
  changePhoneByEmail: ChangePhoneByEmail,
): Promise<AuthApiResult<true>> {
  const result = await changePhoneByEmail({
    email: payload.email.trim(),
    newPhone: payload.newPhone,
    code: payload.code,
  });
  return result;
}
