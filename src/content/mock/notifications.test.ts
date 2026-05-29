import { describe, expect, it } from 'vitest';
import { getNotificationHref } from './notifications';

describe('notification route helpers', () => {
  it('does not navigate notifications without a related target', () => {
    expect(getNotificationHref('account_status', '0')).toBeNull();
    expect(getNotificationHref('interaction_reply', '0')).toBeNull();
  });

  it('routes backend-backed notifications with related ids to review pages', () => {
    expect(getNotificationHref('interaction_reply', '8')).toBe('/review/8');
    expect(getNotificationHref('review_audit', '9')).toBe('/review/9');
  });
});
