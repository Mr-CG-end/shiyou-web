import { beforeEach, describe, expect, it, vi } from 'vitest';
import { refreshAuthToken } from '@/libs/api/auth';
import type { AuthSession } from '@/types/auth';
import {
  clearExplicitLogoutFlag,
  clearSession,
  getSession,
  isExplicitLogoutPending,
  refreshSession,
  restoreSession,
  setExplicitLogoutFlag,
  setSession,
  subscribeSessionClear,
} from './session';

vi.mock('@/libs/api/auth', () => ({
  refreshAuthToken: vi.fn(),
}));

const refreshAuthTokenMock = vi.mocked(refreshAuthToken);

const sample: AuthSession = {
  token: 'mock.token.xyz',
  accessTokenExpire: 900,
  issuedAt: 1_700_000_000_000,
};

describe('session helpers', () => {
  beforeEach(() => {
    clearExplicitLogoutFlag();
    clearSession();
    refreshAuthTokenMock.mockReset();
  });

  it('returns null when no session is cached', () => {
    expect(getSession()).toBeNull();
  });

  it('caches and retrieves a valid session in memory', () => {
    setSession(sample);
    expect(getSession()).toEqual(sample);
  });

  it('removes the session via clearSession', () => {
    setSession(sample);
    clearSession();
    expect(getSession()).toBeNull();
  });

  it('keeps an explicit logout pending until the login route takes ownership', () => {
    setExplicitLogoutFlag();

    expect(isExplicitLogoutPending()).toBe(true);
    expect(isExplicitLogoutPending()).toBe(true);

    clearExplicitLogoutFlag();

    expect(isExplicitLogoutPending()).toBe(false);
  });

  it('does not restore from refresh cookie after an explicit session clear', async () => {
    setSession(sample);
    clearSession({ preventRestore: true });
    refreshAuthTokenMock.mockResolvedValue({
      ok: true,
      data: {
        token: 'mock.access.refreshed',
        accessTokenExpire: 900,
      },
    });

    await expect(restoreSession()).resolves.toBeNull();

    expect(refreshAuthTokenMock).not.toHaveBeenCalled();
    expect(getSession()).toBeNull();
  });

  it('notifies subscribers when the session is cleared', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSessionClear(listener);

    clearSession();

    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('returns the cached session without refreshing again', async () => {
    setSession(sample);
    await expect(restoreSession()).resolves.toEqual(sample);
    expect(refreshAuthTokenMock).not.toHaveBeenCalled();
  });

  it('force-refreshes a cached session when requested', async () => {
    setSession(sample);
    refreshAuthTokenMock.mockResolvedValue({
      ok: true,
      data: {
        token: 'mock.access.forced-refresh',
        accessTokenExpire: 900,
      },
    });

    await expect(refreshSession()).resolves.toEqual({
      token: 'mock.access.forced-refresh',
      accessTokenExpire: 900,
      issuedAt: expect.any(Number),
    });
    expect(getSession()).toEqual({
      token: 'mock.access.forced-refresh',
      accessTokenExpire: 900,
      issuedAt: expect.any(Number),
    });
    expect(refreshAuthTokenMock).toHaveBeenCalledWith({});
  });

  it('restores a session through the refresh-token cookie', async () => {
    refreshAuthTokenMock.mockResolvedValue({
      ok: true,
      data: {
        token: 'mock.access.refreshed',
        accessTokenExpire: 900,
      },
    });

    await expect(restoreSession()).resolves.toEqual({
      token: 'mock.access.refreshed',
      accessTokenExpire: 900,
      issuedAt: expect.any(Number),
    });
    expect(getSession()).toEqual({
      token: 'mock.access.refreshed',
      accessTokenExpire: 900,
      issuedAt: expect.any(Number),
    });
    expect(refreshAuthTokenMock).toHaveBeenCalledWith({});
  });

  it('shares an in-flight restore request between concurrent callers', async () => {
    refreshAuthTokenMock.mockResolvedValue({
      ok: true,
      data: {
        token: 'mock.access.refreshed',
        accessTokenExpire: 900,
      },
    });

    const [first, second] = await Promise.all([restoreSession(), restoreSession()]);

    expect(first).toEqual({
      token: 'mock.access.refreshed',
      accessTokenExpire: 900,
      issuedAt: expect.any(Number),
    });
    expect(second).toEqual(first);
    expect(refreshAuthTokenMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the session empty when refresh fails', async () => {
    refreshAuthTokenMock.mockResolvedValue({
      ok: false,
      error: {
        code: 'network_error',
        message: '登录身份已过期',
      },
    });

    await expect(restoreSession()).resolves.toBeNull();
    expect(getSession()).toBeNull();
  });

  it('does not retry refresh after a failed restore attempt in the same page lifetime', async () => {
    refreshAuthTokenMock.mockResolvedValue({
      ok: false,
      error: {
        code: 'network_error',
        message: '登录身份已过期',
      },
    });

    await expect(restoreSession()).resolves.toBeNull();
    await expect(restoreSession()).resolves.toBeNull();

    expect(refreshAuthTokenMock).toHaveBeenCalledTimes(1);
  });

  it('silently refreshes the cached session before the access token expires', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-06-08T08:00:00.000Z'));

      refreshAuthTokenMock.mockResolvedValue({
        ok: true,
        data: {
          token: 'mock.access.refreshed',
          accessTokenExpire: 900,
        },
      });

      setSession({
        token: 'mock.access.original',
        accessTokenExpire: 900,
        issuedAt: Date.now(),
      });

      await vi.advanceTimersByTimeAsync(839_999);
      expect(refreshAuthTokenMock).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect(refreshAuthTokenMock).toHaveBeenCalledWith({});
      expect(getSession()).toEqual({
        token: 'mock.access.refreshed',
        accessTokenExpire: 900,
        issuedAt: expect.any(Number),
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('notifies subscribers when a scheduled refresh expires the session', async () => {
    vi.useFakeTimers();
    const listener = vi.fn();
    const unsubscribe = subscribeSessionClear(listener);
    try {
      vi.setSystemTime(new Date('2026-06-08T08:00:00.000Z'));
      refreshAuthTokenMock.mockResolvedValue({
        ok: false,
        error: {
          code: 'network_error',
          message: '登录身份已过期',
        },
      });

      setSession({
        token: 'mock.access.original',
        accessTokenExpire: 900,
        issuedAt: Date.now(),
      });

      await vi.advanceTimersByTimeAsync(840_000);

      expect(getSession()).toBeNull();
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      unsubscribe();
      vi.useRealTimers();
    }
  });
});
