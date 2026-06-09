import * as z from 'zod';
import { isValidEmail } from './account';

const PHONE_PATTERN = /^1[3-9]\d{9}$/;
const CODE_PATTERN = /^\d{6}$/;

export const phoneSchema = z.string().trim().regex(PHONE_PATTERN, '请输入正确的手机号');

export const codeSchema = z.string().trim().regex(CODE_PATTERN, '请输入 6 位数字验证码');

export const passwordSchema = z
  .string()
  .min(6, '密码长度需至少 6 位')
  .max(32, '密码长度不能超过 32 位');

/**
 * Check whether a phone candidate matches the 11-digit Chinese mobile pattern.
 * @param value Raw phone input.
 * @returns True when the value satisfies the pattern.
 */
export function isValidPhone(value: string): boolean {
  return PHONE_PATTERN.test(value.trim());
}

/**
 * Check whether a verification code candidate is a 6-digit numeric string.
 * @param value Raw code input.
 * @returns True when the value satisfies the pattern.
 */
export function isValidCode(value: string): boolean {
  return CODE_PATTERN.test(value.trim());
}

/**
 * Strip all non-digit characters from a phone input and cap to 11 digits.
 * @param value Raw input from the phone field.
 * @returns Sanitized digit-only string.
 */
export function sanitizePhone(value: string): string {
  return value.replaceAll(/\D/g, '').slice(0, 11);
}

/**
 * Strip all non-digit characters from a verification code input and cap to 6 digits.
 * @param value Raw input from the code field.
 * @returns Sanitized digit-only string.
 */
export function sanitizeCode(value: string): string {
  return value.replaceAll(/\D/g, '').slice(0, 6);
}

export function canSendVerificationCode(input: {
  phone: string;
  countdown: number;
  isSendingCode: boolean;
}): boolean {
  return isValidPhone(input.phone) && input.countdown === 0 && !input.isSendingCode;
}

export function canSendRecoverAccountCode(input: {
  email: string;
  countdown: number;
  isSendingCode: boolean;
  isSubmitting: boolean;
}): boolean {
  return (
    isValidEmail(input.email) &&
    input.countdown === 0 &&
    !input.isSendingCode &&
    !input.isSubmitting
  );
}

export function canSubmitPhoneCodeLogin(input: {
  phone: string;
  code: string;
  isSubmitting: boolean;
}): boolean {
  return input.phone.length > 0 && input.code.length > 0 && !input.isSubmitting;
}

export function canSubmitPasswordLogin(input: {
  phone: string;
  password: string;
  isSubmitting: boolean;
}): boolean {
  return input.phone.length > 0 && input.password.length > 0 && !input.isSubmitting;
}

export function canSubmitRecoverAccount(input: {
  email: string;
  newPhone: string;
  code: string;
  isSubmitting: boolean;
}): boolean {
  return (
    isValidEmail(input.email) &&
    isValidPhone(input.newPhone) &&
    isValidCode(input.code) &&
    !input.isSubmitting
  );
}
