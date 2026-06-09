import { describe, expect, it } from 'vitest';
import {
  canSendRecoverAccountCode,
  canSendVerificationCode,
  canSubmitPasswordLogin,
  canSubmitPhoneCodeLogin,
  canSubmitRecoverAccount,
  codeSchema,
  isValidCode,
  isValidPhone,
  passwordSchema,
  phoneSchema,
  sanitizeCode,
  sanitizePhone,
} from './auth';

describe('phoneSchema', () => {
  it('accepts an 11-digit phone starting with 1', () => {
    expect(phoneSchema.safeParse('13800000000').success).toBe(true);
  });

  it('rejects shorter input', () => {
    expect(phoneSchema.safeParse('1380000000').success).toBe(false);
  });

  it('rejects non-digit characters', () => {
    expect(phoneSchema.safeParse('1380000000a').success).toBe(false);
  });

  it('rejects numbers that do not start with 1', () => {
    expect(phoneSchema.safeParse('23800000000').success).toBe(false);
  });

  it('rejects 11-digit numbers whose second digit is not in 3-9', () => {
    expect(phoneSchema.safeParse('10000000000').success).toBe(false);
    expect(phoneSchema.safeParse('11133333333').success).toBe(false);
    expect(phoneSchema.safeParse('12000000000').success).toBe(false);
  });
});

describe('codeSchema', () => {
  it('accepts a 6-digit numeric code', () => {
    expect(codeSchema.safeParse('123456').success).toBe(true);
  });

  it('rejects a code shorter than 6 digits', () => {
    expect(codeSchema.safeParse('12345').success).toBe(false);
  });

  it('rejects a code with non-digit characters', () => {
    expect(codeSchema.safeParse('12345a').success).toBe(false);
  });
});

describe('passwordSchema', () => {
  it('accepts a 6-character password', () => {
    expect(passwordSchema.safeParse('abc123').success).toBe(true);
  });

  it('rejects a 5-character password', () => {
    expect(passwordSchema.safeParse('abc12').success).toBe(false);
  });

  it('rejects a password longer than 32 characters', () => {
    expect(passwordSchema.safeParse('a'.repeat(33)).success).toBe(false);
  });
});

describe('isValidPhone', () => {
  it('returns true for a valid phone', () => {
    expect(isValidPhone('13800000000')).toBe(true);
  });

  it('returns false when surrounded by whitespace internally', () => {
    expect(isValidPhone('138 0000 0000')).toBe(false);
  });

  it('returns false for 11-digit numbers with an invalid carrier prefix', () => {
    expect(isValidPhone('11133333333')).toBe(false);
    expect(isValidPhone('12000000000')).toBe(false);
  });
});

describe('isValidCode', () => {
  it('returns true for a 6-digit numeric code', () => {
    expect(isValidCode('654321')).toBe(true);
  });

  it('returns false for non-numeric characters', () => {
    expect(isValidCode('12345b')).toBe(false);
  });
});

describe('sanitizePhone', () => {
  it('strips non-digit characters', () => {
    expect(sanitizePhone('+86 138-0000-0000')).toBe('8613800000000'.slice(0, 11));
  });

  it('caps the result to 11 digits', () => {
    expect(sanitizePhone('1380000000099')).toBe('13800000000');
  });
});

describe('sanitizeCode', () => {
  it('strips non-digit characters', () => {
    expect(sanitizeCode('1-2-3-4-5-6')).toBe('123456');
  });

  it('caps the result to 6 digits', () => {
    expect(sanitizeCode('1234567')).toBe('123456');
  });
});

describe('auth form availability rules', () => {
  it('allows sending a recovery email code only while the form is idle', () => {
    expect(
      canSendRecoverAccountCode({
        email: 'student@qq.com',
        countdown: 0,
        isSendingCode: false,
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSendRecoverAccountCode({
        email: 'student@qq.com',
        countdown: 0,
        isSendingCode: false,
        isSubmitting: true,
      }),
    ).toBe(false);
  });

  it('allows sending a verification code only for a valid idle phone field', () => {
    expect(
      canSendVerificationCode({
        phone: '13800000000',
        countdown: 0,
        isSendingCode: false,
      }),
    ).toBe(true);
    expect(
      canSendVerificationCode({
        phone: '1380000000',
        countdown: 0,
        isSendingCode: false,
      }),
    ).toBe(false);
    expect(
      canSendVerificationCode({
        phone: '13800000000',
        countdown: 12,
        isSendingCode: false,
      }),
    ).toBe(false);
    expect(
      canSendVerificationCode({
        phone: '13800000000',
        countdown: 0,
        isSendingCode: true,
      }),
    ).toBe(false);
  });

  it('allows phone-code login attempts when phone and code are present, regardless of agreement', () => {
    expect(
      canSubmitPhoneCodeLogin({
        phone: '13800000000',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPhoneCodeLogin({
        phone: '13800000000',
        code: '12345',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPhoneCodeLogin({
        phone: '1380000000',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPhoneCodeLogin({
        phone: '13800000000',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPhoneCodeLogin({
        phone: '13800000000',
        code: '123456',
        isSubmitting: true,
      }),
    ).toBe(false);
  });

  it('allows password login attempts when phone and password are present, regardless of agreement', () => {
    expect(
      canSubmitPasswordLogin({
        phone: '13800000000',
        password: 'x',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPasswordLogin({
        phone: '13800000000',
        password: '',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitPasswordLogin({
        phone: '13800000000',
        password: 'x',
        isSubmitting: false,
      }),
    ).toBe(true);
    expect(
      canSubmitPasswordLogin({
        phone: '1380000000',
        password: 'x',
        isSubmitting: false,
      }),
    ).toBe(true);
  });

  it('allows account recovery only when email, new phone, and code are present', () => {
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '17656192728',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(true);

    expect(
      canSubmitRecoverAccount({
        email: '',
        newPhone: '17656192728',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '17656192728',
        code: '',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '17656192728',
        code: '123456',
        isSubmitting: true,
      }),
    ).toBe(false);
  });

  it('keeps account recovery disabled while any field has an invalid format', () => {
    expect(
      canSubmitRecoverAccount({
        email: 'student',
        newPhone: '17656192728',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '123',
        code: '123456',
        isSubmitting: false,
      }),
    ).toBe(false);
    expect(
      canSubmitRecoverAccount({
        email: 'student@qq.com',
        newPhone: '17656192728',
        code: '123',
        isSubmitting: false,
      }),
    ).toBe(false);
  });
});
