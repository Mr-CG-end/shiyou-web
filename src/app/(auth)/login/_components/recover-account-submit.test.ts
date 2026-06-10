import { describe, expect, it, vi } from 'vitest';
import { submitRecoverAccountChange } from './recover-account-submit';

describe('submitRecoverAccountChange', () => {
  it('verifies the find-phone email code before changing the account phone', async () => {
    const calls: string[] = [];
    const verifyEmailCode = vi.fn(async () => {
      calls.push('verify');
      return { ok: true as const, data: true as const };
    });
    const changePhoneByEmail = vi.fn(async () => {
      calls.push('change');
      return { ok: true as const, data: true as const };
    });

    const result = await submitRecoverAccountChange(
      {
        email: ' student@qq.com ',
        code: '075599',
        newPhone: '17656192728',
      },
      { changePhoneByEmail, verifyEmailCode },
    );

    expect(verifyEmailCode).toHaveBeenCalledWith('student@qq.com', '075599', 'find_phone');
    expect(changePhoneByEmail).toHaveBeenCalledWith({
      email: 'student@qq.com',
      newPhone: '17656192728',
      code: '075599',
    });
    expect(calls).toEqual(['verify', 'change']);
    expect(result).toEqual({ ok: true, data: true });
  });

  it('does not change the phone when email-code verification fails', async () => {
    const verifyError = { code: 'unknown' as const, message: '邮箱验证码错误或已过期' };
    const verifyEmailCode = vi.fn(async () => ({ ok: false as const, error: verifyError }));
    const changePhoneByEmail = vi.fn();

    const result = await submitRecoverAccountChange(
      {
        email: 'student@qq.com',
        code: '000000',
        newPhone: '17656192728',
      },
      { changePhoneByEmail, verifyEmailCode },
    );

    expect(verifyEmailCode).toHaveBeenCalledWith('student@qq.com', '000000', 'find_phone');
    expect(changePhoneByEmail).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: false, error: verifyError });
  });
});
