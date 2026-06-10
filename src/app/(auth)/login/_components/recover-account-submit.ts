import type { AuthApiResult, ChangePhoneByEmailRequest } from '@/types/auth';

type VerifyEmailCode = (
  email: string,
  code: string,
  scene: 'find_phone',
) => Promise<AuthApiResult<true>>;

type ChangePhoneByEmail = (payload: ChangePhoneByEmailRequest) => Promise<AuthApiResult<true>>;

export async function submitRecoverAccountChange(
  payload: ChangePhoneByEmailRequest,
  actions: {
    changePhoneByEmail: ChangePhoneByEmail;
    verifyEmailCode: VerifyEmailCode;
  },
): Promise<AuthApiResult<true>> {
  const email = payload.email.trim();
  const verifyResult = await actions.verifyEmailCode(email, payload.code, 'find_phone');
  if (!verifyResult.ok) {
    return verifyResult;
  }

  return actions.changePhoneByEmail({
    email,
    newPhone: payload.newPhone,
    code: payload.code,
  });
}
