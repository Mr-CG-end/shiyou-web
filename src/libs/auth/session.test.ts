import { beforeEach, describe, expect, it, vi } from 'vitest';
import { refreshAuthToken } from '@/libs/api/auth';
import type { AuthSession } from '@/types/auth';
import {
  clearSession,
  getSession,
  refreshSession,
  restoreSession,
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
});
