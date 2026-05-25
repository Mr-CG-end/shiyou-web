import { describe, expect, it } from 'vitest';
import { normalizeSharedAuthPhone } from './auth-phone';

describe('auth shared phone helper', () => {
  it('normalizes a phone value shared by login tabs', () => {
    expect(normalizeSharedAuthPhone('176 5619-2728 extra')).toBe('17656192728');
  });
});
