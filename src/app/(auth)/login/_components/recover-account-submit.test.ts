import { describe, expect, it, vi } from 'vitest';
import { submitRecoverAccountStep1, submitRecoverAccountStep2 } from './recover-account-submit';

describe('recover-account-submit', () => {
  describe('submitRecoverAccountStep1', () => {
    it('verifies the find-phone email code', async () => {
      const verifyEmailCode = vi.fn().mockResolvedValue({ ok: true as const, data: true as const });

      const result = await submitRecoverAccountStep1(' student@qq.com ', '075599', verifyEmailCode);

      expect(verifyEmailCode).toHaveBeenCalledWith('student@qq.com', '075599', 'find_phone');
      expect(result).toEqual({ ok: true, data: true });
    });
  });

  describe('submitRecoverAccountStep2', () => {
    it('submits the phone change with sms code', async () => {
      const changePhoneByEmail = vi
        .fn()
        .mockResolvedValue({ ok: true as const, data: true as const });

      const result = await submitRecoverAccountStep2(
        {
          email: ' student@qq.com ',
          code: '123456',
          newPhone: '17656192728',
        },
        changePhoneByEmail,
      );

      expect(changePhoneByEmail).toHaveBeenCalledWith({
        email: 'student@qq.com',
        newPhone: '17656192728',
        code: '123456',
      });
      expect(result).toEqual({ ok: true, data: true });
    });
  });
});
