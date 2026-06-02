import { describe, expect, it, vi } from 'vitest';
import {
  resetNotificationAuthState,
  shouldRefreshUnreadBaseline,
} from './NotificationsRealtimeBridge';

describe('NotificationsRealtimeBridge', () => {
  it('refreshes the unread baseline on any authenticated page', () => {
    expect(
      shouldRefreshUnreadBaseline({
        hasAuthChecked: true,
        isAuthenticated: true,
      }),
    ).toBe(true);
  });

  it('waits until auth is checked and confirmed before refreshing unread count', () => {
    expect(
      shouldRefreshUnreadBaseline({
        hasAuthChecked: false,
        isAuthenticated: true,
      }),
    ).toBe(false);

    expect(
      shouldRefreshUnreadBaseline({
        hasAuthChecked: true,
        isAuthenticated: false,
      }),
    ).toBe(false);
  });

  it('clears unread state when the auth session is cleared', () => {
    const actions = {
      setHasAuthChecked: vi.fn(),
      setIsAuthenticated: vi.fn(),
      setItems: vi.fn(),
      setSessionToken: vi.fn(),
      setUnreadCount: vi.fn(),
    };

    resetNotificationAuthState(actions);

    expect(actions.setHasAuthChecked).toHaveBeenCalledWith(true);
    expect(actions.setIsAuthenticated).toHaveBeenCalledWith(false);
    expect(actions.setItems).toHaveBeenCalledWith([]);
    expect(actions.setSessionToken).toHaveBeenCalledWith(null);
    expect(actions.setUnreadCount).toHaveBeenCalledWith(0);
  });
});
