import { describe, expect, it } from 'vitest';
import { buildLoginRedirectHref, isAuthRequiredPath } from './auth-required-routes';

describe('auth required main routes', () => {
  it('requires auth for publish, notifications and profile routes', () => {
    expect(isAuthRequiredPath('/publish')).toBe(true);
    expect(isAuthRequiredPath('/notifications')).toBe(true);
    expect(isAuthRequiredPath('/profile/settings')).toBe(true);
    expect(isAuthRequiredPath('/')).toBe(false);
    expect(isAuthRequiredPath('/rankings')).toBe(false);
  });

  it('builds a login redirect that preserves the target path and query', () => {
    expect(buildLoginRedirectHref('/notifications', '?tab=all')).toBe(
      '/login?redirect=%2Fnotifications%3Ftab%3Dall',
    );
  });
});
