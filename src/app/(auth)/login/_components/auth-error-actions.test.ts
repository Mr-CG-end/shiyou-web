import { describe, expect, it } from 'vitest';
import { appCopy } from '@/content/copy';
import type { AuthError } from '@/types/auth';
import {
  getPasswordLoginErrorAction,
  getPhoneCodeLoginErrorAction,
  getPhoneCodeSendErrorAction,
} from './auth-error-actions';

const { errors } = appCopy.authPage;

function authError(code: AuthError['code']): AuthError {
  return { code, message: code };
}

describe('getPhoneCodeSendErrorAction', () => {
  it('maps captcha and send-code failures to actionable UI states', () => {
    expect(getPhoneCodeSendErrorAction(authError('captcha_invalid'))).toEqual({
      kind: 'captcha',
      message: errors.captchaInvalid,
    });
    expect(getPhoneCodeSendErrorAction(authError('phone_locked'))).toEqual({
      kind: 'toast',
      message: errors.phoneLocked,
    });
    expect(getPhoneCodeSendErrorAction(authError('send_failed'))).toEqual({
      kind: 'toast',
      message: errors.sendCodeFailed,
    });
  });
});

describe('getPhoneCodeLoginErrorAction', () => {
  it('preserves phone input while clearing invalid or expired codes', () => {
    expect(getPhoneCodeLoginErrorAction(authError('code_expired'))).toEqual({
      clearCode: true,
      field: 'code',
      kind: 'field',
      message: errors.codeExpired,
      resetCountdown: true,
    });
    expect(getPhoneCodeLoginErrorAction(authError('code_invalid'))).toEqual({
      clearCode: true,
      field: 'code',
      kind: 'field',
      message: errors.codeInvalid,
    });
  });

  it('maps locked and deactivated accounts to explicit messages', () => {
    expect(getPhoneCodeLoginErrorAction(authError('phone_locked'))).toEqual({
      kind: 'toast',
      message: errors.phoneLocked,
    });
    expect(getPhoneCodeLoginErrorAction(authError('account_deactivated'))).toEqual({
      kind: 'toast',
      message: errors.accountDeactivated,
    });
  });
});

describe('getPasswordLoginErrorAction', () => {
  it('clears password-only state for credential failures', () => {
    expect(getPasswordLoginErrorAction(authError('credentials_invalid'))).toEqual({
      clearCaptchaToken: true,
      clearPassword: true,
      field: 'password',
      incrementFailureCount: true,
      kind: 'field',
      message: errors.passwordInvalid,
    });
  });

  it('forces captcha retry when backend rejects the captcha token', () => {
    expect(getPasswordLoginErrorAction(authError('captcha_invalid'))).toEqual({
      clearCaptchaToken: true,
      kind: 'captcha',
      message: errors.captchaInvalid,
    });
  });

  it('maps locked and deactivated accounts without clearing user input', () => {
    expect(getPasswordLoginErrorAction(authError('phone_locked'))).toEqual({
      clearCaptchaToken: true,
      kind: 'toast',
      message: errors.phoneLocked,
    });
    expect(getPasswordLoginErrorAction(authError('account_deactivated'))).toEqual({
      clearCaptchaToken: true,
      kind: 'toast',
      message: errors.accountDeactivated,
    });
  });
});
