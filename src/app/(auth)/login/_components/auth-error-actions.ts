import { appCopy } from '@/content/copy';
import type { AuthError } from '@/types/auth';

const errorCopy = appCopy.authPage.errors;

type AuthErrorAction =
  | {
      kind: 'banned';
      clearCaptchaToken?: boolean;
    }
  | {
      kind: 'captcha';
      message?: string;
      clearCaptchaToken?: boolean;
    }
  | {
      kind: 'field';
      field: 'phone' | 'code' | 'password';
      message: string;
      clearCode?: boolean;
      resetCountdown?: boolean;
      clearPassword?: boolean;
      clearCaptchaToken?: boolean;
      incrementFailureCount?: boolean;
    }
  | {
      kind: 'toast';
      message: string;
      clearCaptchaToken?: boolean;
    };

const phoneCodeSendErrorActions: Record<AuthError['code'], AuthErrorAction> = {
  account_banned: { kind: 'banned' },
  account_deactivated: { kind: 'toast', message: errorCopy.accountDeactivated },
  captcha_invalid: { kind: 'captcha', message: errorCopy.captchaInvalid },
  captcha_not_needed: { kind: 'toast', message: errorCopy.sendCodeFailed },
  captcha_required: { kind: 'captcha' },
  code_expired: { kind: 'toast', message: errorCopy.sendCodeFailed },
  code_invalid: { kind: 'toast', message: errorCopy.sendCodeFailed },
  credentials_invalid: { kind: 'toast', message: errorCopy.sendCodeFailed },
  network_error: { kind: 'toast', message: errorCopy.networkError },
  password_not_set: { kind: 'toast', message: errorCopy.sendCodeFailed },
  phone_invalid: { kind: 'field', field: 'phone', message: errorCopy.phoneInvalid },
  phone_locked: { kind: 'toast', message: errorCopy.phoneLocked },
  rate_limited: { kind: 'toast', message: errorCopy.rateLimited },
  send_failed: { kind: 'toast', message: errorCopy.sendCodeFailed },
  unknown: { kind: 'toast', message: errorCopy.sendCodeFailed },
};

const phoneCodeLoginErrorActions: Record<AuthError['code'], AuthErrorAction> = {
  account_banned: { kind: 'banned' },
  account_deactivated: { kind: 'toast', message: errorCopy.accountDeactivated },
  captcha_invalid: { kind: 'captcha', message: errorCopy.captchaInvalid },
  captcha_not_needed: { kind: 'toast', message: errorCopy.unknown },
  captcha_required: { kind: 'captcha' },
  code_expired: {
    kind: 'field',
    field: 'code',
    message: errorCopy.codeExpired,
    clearCode: true,
    resetCountdown: true,
  },
  code_invalid: {
    kind: 'field',
    field: 'code',
    message: errorCopy.codeInvalid,
    clearCode: true,
  },
  credentials_invalid: { kind: 'toast', message: errorCopy.unknown },
  network_error: { kind: 'toast', message: errorCopy.networkError },
  password_not_set: { kind: 'toast', message: errorCopy.unknown },
  phone_invalid: { kind: 'field', field: 'phone', message: errorCopy.phoneInvalid },
  phone_locked: { kind: 'toast', message: errorCopy.phoneLocked },
  rate_limited: { kind: 'toast', message: errorCopy.rateLimited },
  send_failed: { kind: 'toast', message: errorCopy.sendCodeFailed },
  unknown: { kind: 'toast', message: errorCopy.unknown },
};

const passwordLoginErrorActions: Record<AuthError['code'], AuthErrorAction> = {
  account_banned: { kind: 'banned', clearCaptchaToken: true },
  account_deactivated: {
    kind: 'toast',
    message: errorCopy.accountDeactivated,
    clearCaptchaToken: true,
  },
  captcha_invalid: { kind: 'captcha', message: errorCopy.captchaInvalid, clearCaptchaToken: true },
  captcha_not_needed: { kind: 'toast', message: errorCopy.unknown, clearCaptchaToken: true },
  captcha_required: { kind: 'captcha' },
  code_expired: { kind: 'toast', message: errorCopy.unknown, clearCaptchaToken: true },
  code_invalid: { kind: 'toast', message: errorCopy.unknown, clearCaptchaToken: true },
  credentials_invalid: {
    kind: 'field',
    field: 'password',
    message: errorCopy.passwordInvalid,
    clearPassword: true,
    clearCaptchaToken: true,
    incrementFailureCount: true,
  },
  network_error: { kind: 'toast', message: errorCopy.networkError },
  password_not_set: { kind: 'toast', message: errorCopy.passwordInvalid, clearCaptchaToken: true },
  phone_invalid: {
    kind: 'field',
    field: 'phone',
    message: errorCopy.phoneInvalid,
    clearCaptchaToken: true,
  },
  phone_locked: { kind: 'toast', message: errorCopy.phoneLocked, clearCaptchaToken: true },
  rate_limited: { kind: 'toast', message: errorCopy.rateLimited, clearCaptchaToken: true },
  send_failed: { kind: 'toast', message: errorCopy.unknown, clearCaptchaToken: true },
  unknown: { kind: 'toast', message: errorCopy.unknown, clearCaptchaToken: true },
};

export function getPhoneCodeSendErrorAction(error: AuthError): AuthErrorAction {
  return phoneCodeSendErrorActions[error.code];
}

export function getPhoneCodeLoginErrorAction(error: AuthError): AuthErrorAction {
  return phoneCodeLoginErrorActions[error.code];
}

export function getPasswordLoginErrorAction(error: AuthError): AuthErrorAction {
  return passwordLoginErrorActions[error.code];
}
