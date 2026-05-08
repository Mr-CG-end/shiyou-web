import type {
  AuthApiResult,
  LoginByCodeRequest,
  LoginByCodeResponse,
  LoginByPasswordRequest,
  LoginByPasswordResponse,
  SendCodeRequest,
  SendCodeResponse,
} from '@/types/auth';
import { postJson } from './client';

/**
 * Request a verification SMS for the supplied phone number.
 * @param payload Phone and optional captcha token gathered from the form.
 * @returns API result envelope describing cooldown or error details.
 */
export async function sendVerificationCode(
  payload: SendCodeRequest,
): Promise<AuthApiResult<SendCodeResponse>> {
  const result = await postJson<SendCodeResponse>('/api/auth/send-code', payload);
  return result;
}

/**
 * Submit phone + verification code to log in or auto-register the account.
 * @param payload Phone and verification code from the verification form.
 * @returns API result envelope containing the session and new-user flag.
 */
export async function loginByCode(
  payload: LoginByCodeRequest,
): Promise<AuthApiResult<LoginByCodeResponse>> {
  const result = await postJson<LoginByCodeResponse>('/api/auth/login-by-code', payload);
  return result;
}

/**
 * Submit phone + password to log in.
 * @param payload Phone, password, and optional captcha token from the password form.
 * @returns API result envelope containing the session on success.
 */
export async function loginByPassword(
  payload: LoginByPasswordRequest,
): Promise<AuthApiResult<LoginByPasswordResponse>> {
  const result = await postJson<LoginByPasswordResponse>('/api/auth/login-by-password', payload);
  return result;
}
