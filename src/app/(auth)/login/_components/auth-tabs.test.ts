import { describe, expect, it } from 'vitest';
import { shouldShowResetPasswordHint, tabKeyFromQuery, tabKeyToQuery } from './auth-tabs';

describe('auth tab helpers', () => {
  it('normalizes URL tab query values', () => {
    expect(tabKeyFromQuery(null)).toBe('phoneCode');
    expect(tabKeyFromQuery('code')).toBe('phoneCode');
    expect(tabKeyFromQuery('password')).toBe('password');
    expect(tabKeyToQuery('phoneCode')).toBe('code');
    expect(tabKeyToQuery('password')).toBe('password');
  });

  it('shows the reset-password hint only after the forgot-password entry switches tabs', () => {
    expect(shouldShowResetPasswordHint('phoneCode', 'forgotPassword')).toBe(true);
    expect(shouldShowResetPasswordHint('phoneCode', 'direct')).toBe(false);
    expect(shouldShowResetPasswordHint('password', 'forgotPassword')).toBe(false);
  });
});
