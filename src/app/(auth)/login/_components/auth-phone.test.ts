import { describe, expect, it } from 'vitest';
import { normalizeSharedAuthPhone, shouldResetPhoneCodeState } from './auth-phone';

describe('auth shared phone helper', () => {
  it('normalizes a phone value shared by login tabs', () => {
    expect(normalizeSharedAuthPhone('176 5619-2728 extra')).toBe('17656192728');
  });

  it('resets sent-code state when the shared phone changes', () => {
    expect(shouldResetPhoneCodeState('17656192728', '13800000000')).toBe(true);
    expect(shouldResetPhoneCodeState('17656192728', '176 5619-2728')).toBe(false);
    expect(shouldResetPhoneCodeState(null, '13800000000')).toBe(false);
  });
});
