import { getAuthDeviceId } from '@/libs/auth/device';
import { clearSession } from '@/libs/auth/session';
import type { AccountInfo } from '@/types/account';
import type { AuthApiResult, AuthError } from '@/types/auth';
import { getBackendJson, postBackendJson } from './client';
import type { BackendApiEnvelope } from './client';

type SmsScene = 'reset_pwd' | 'change_phone' | 'bind_email';
type EmailScene = 'reset_pwd' | 'bind_email' | 'find_phone';

const ACCOUNT_INFO_ENDPOINT = '/api/v1/users/account_info';
const LOGOUT_ENDPOINT = '/api/v1/auth/logout';
const SMS_SEND_ENDPOINT = '/api/v1/sms_captcha';
const SMS_VERIFY_ENDPOINT = '/api/v1/sms_captcha/verify';
const EMAIL_SEND_ENDPOINT = '/api/v1/email_captcha/send';
const EMAIL_VERIFY_ENDPOINT = '/api/v1/email_captcha/verify';
const CHANGE_PASSWORD_ENDPOINT = '/api/v1/users/change_password';
const CHANGE_PHONE_ENDPOINT = '/api/v1/users/change_phone';
const BIND_EMAIL_ENDPOINT = '/api/v1/users/bind_email';
const DEFAULT_COOLDOWN_SECONDS = 60;

type BackendAccountInfo = {
  phone: string;
  email: string;
  has_password: boolean;
};

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isBackendAccountInfo(value: unknown): value is BackendAccountInfo {
  return (
    isRecord(value) &&
    typeof value.phone === 'string' &&
    typeof value.email === 'string' &&
    typeof value.has_password === 'boolean'
  );
}

function mapEnvelope<T>(
  result: AuthApiResult<BackendApiEnvelope<unknown>>,
  onData: (data: unknown) => AuthApiResult<T>,
): AuthApiResult<T> {
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return onData(result.data.data);
}

function mapCooldown(
  data: unknown,
  key: 'cooldown_seconds' | 'retry_after',
): { cooldownSeconds: number } {
  const value = isRecord(data) ? data[key] : undefined;
  return { cooldownSeconds: typeof value === 'number' ? value : DEFAULT_COOLDOWN_SECONDS };
}

export async function getAccountInfo(): Promise<AuthApiResult<AccountInfo>> {
  const result = await getBackendJson<unknown>(ACCOUNT_INFO_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendAccountInfo(result.data.data)) {
    return makeUnknownError();
  }
  const { data } = result.data;
  return {
    ok: true,
    data: { phone: data.phone, email: data.email, hasPassword: data.has_password },
  };
}

export async function logout(): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(LOGOUT_ENDPOINT, {});
  // 无论后端成功与否都清本地态，避免残留登录状态。
  clearSession({ preventRestore: true });
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: true };
}

export async function sendSmsCode(
  phone: string,
  scene: SmsScene,
): Promise<AuthApiResult<{ cooldownSeconds: number }>> {
  const result = await postBackendJson<unknown>(SMS_SEND_ENDPOINT, {
    phone,
    scene,
    device_id: getAuthDeviceId(),
  });
  return mapEnvelope(result, (data) => ({ ok: true, data: mapCooldown(data, 'cooldown_seconds') }));
}

export async function verifySmsCode(
  phone: string,
  code: string,
  scene: SmsScene,
): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(SMS_VERIFY_ENDPOINT, { phone, code, scene });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function sendEmailCode(
  email: string,
  scene: EmailScene,
): Promise<AuthApiResult<{ cooldownSeconds: number }>> {
  const result = await postBackendJson<unknown>(EMAIL_SEND_ENDPOINT, { email, scene });
  return mapEnvelope(result, (data) => ({ ok: true, data: mapCooldown(data, 'retry_after') }));
}

export async function verifyEmailCode(
  email: string,
  code: string,
  scene: EmailScene,
): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(EMAIL_VERIFY_ENDPOINT, { email, code, scene });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function changePassword(input: {
  newPassword: string;
  confirmPassword: string;
  phone?: string;
  email?: string;
}): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = {
    new_password: input.newPassword,
    confirm_password: input.confirmPassword,
  };
  if (input.phone) {
    body.phone = input.phone;
  }
  if (input.email) {
    body.email = input.email;
  }
  const result = await postBackendJson<unknown>(CHANGE_PASSWORD_ENDPOINT, body);
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function changePhone(input: {
  oldPhone: string;
  newPhone: string;
  newCode: string;
}): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(CHANGE_PHONE_ENDPOINT, {
    old_phone: input.oldPhone,
    new_phone: input.newPhone,
    new_code: input.newCode,
  });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function bindEmail(input: {
  phone?: string;
  email: string;
  code: string;
  oldEmail?: string;
}): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = { email: input.email, code: input.code };
  if (input.phone) {
    body.phone = input.phone;
  }
  if (input.oldEmail) {
    body.old_email = input.oldEmail;
  }
  const result = await postBackendJson<unknown>(BIND_EMAIL_ENDPOINT, body);
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}
