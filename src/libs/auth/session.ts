import { refreshAuthToken } from '@/libs/api/auth';
import type { AuthSession } from '@/types/auth';

/**
 * Client-side access-token session cache.
 *
 * Refresh Token 由后端通过 HttpOnly Cookie 管理；前端只把短期
 * AccessToken 保存在内存里，避免把 token 持久化到 localStorage。
 */
let currentSession: AuthSession | null = null;
let restorePromise: Promise<AuthSession | null> | null = null;
let hasRestoreAttempted = false;
let refreshTimerId: ReturnType<typeof setTimeout> | null = null;
const sessionClearListeners = new Set<() => void>();
const ACCESS_TOKEN_REFRESH_SAFETY_WINDOW_MS = 60_000;
let requestSessionRefresh: (() => Promise<AuthSession | null>) | null = null;
let explicitLogoutFlag = false;
let sessionRestorePrevented = false;

export function setExplicitLogoutFlag(): void {
  explicitLogoutFlag = true;
}

export function isExplicitLogoutPending(): boolean {
  return explicitLogoutFlag;
}

export function clearExplicitLogoutFlag(): void {
  explicitLogoutFlag = false;
}

function clearScheduledRefresh(): void {
  if (refreshTimerId !== null) {
    clearTimeout(refreshTimerId);
    refreshTimerId = null;
  }
}

function notifySessionClear(): void {
  for (const listener of sessionClearListeners) {
    listener();
  }
}

function scheduleSessionRefresh(session: AuthSession): void {
  clearScheduledRefresh();

  const refreshAt = session.issuedAt + session.accessTokenExpire * 1000;
  const refreshDelayMs = Math.max(
    0,
    refreshAt - ACCESS_TOKEN_REFRESH_SAFETY_WINDOW_MS - Date.now(),
  );

  refreshTimerId = setTimeout(() => {
    refreshTimerId = null;
    if (restorePromise !== null || requestSessionRefresh === null) {
      return;
    }
    hasRestoreAttempted = true;
    void requestSessionRefresh();
  }, refreshDelayMs);
}

requestSessionRefresh = async function requestSessionRefreshImpl(): Promise<AuthSession | null> {
  restorePromise = (async () => {
    const result = await refreshAuthToken({});
    if (!result.ok) {
      const hadSession = currentSession !== null;
      clearScheduledRefresh();
      currentSession = null;
      if (hadSession) {
        notifySessionClear();
      }
      return null;
    }
    if (sessionRestorePrevented) {
      return null;
    }

    const session: AuthSession = {
      token: result.data.token,
      accessTokenExpire: result.data.accessTokenExpire,
      issuedAt: Date.now(),
    };
    currentSession = session;
    scheduleSessionRefresh(session);
    return session;
  })();

  try {
    return await restorePromise;
  } finally {
    restorePromise = null;
  }
};

/**
 * Read the current in-memory auth session.
 * @returns The cached auth session, or null when no access token is held.
 */
export function getSession(): AuthSession | null {
  return currentSession;
}

/**
 * Cache the latest short-lived access token in memory.
 * @param session The session returned by a successful login or refresh request.
 */
export function setSession(session: AuthSession): void {
  sessionRestorePrevented = false;
  currentSession = session;
  hasRestoreAttempted = false;
  scheduleSessionRefresh(session);
}

export function subscribeSessionClear(listener: () => void): () => void {
  sessionClearListeners.add(listener);
  return () => {
    sessionClearListeners.delete(listener);
  };
}

/**
 * Clear the in-memory auth session. HttpOnly Cookie cleanup must be handled by backend logout.
 * @param options Options for explicit logout flows that should not auto-restore from cookies.
 */
export function clearSession(options?: { preventRestore?: boolean }): void {
  clearScheduledRefresh();
  currentSession = null;
  sessionRestorePrevented = options?.preventRestore === true;
  hasRestoreAttempted = sessionRestorePrevented;
  notifySessionClear();
}

/**
 * Restore the access-token session through the backend refresh-token Cookie.
 * @returns The restored auth session, or null when refresh is unavailable.
 */
export async function restoreSession(): Promise<AuthSession | null> {
  if (sessionRestorePrevented) {
    return null;
  }
  if (currentSession !== null) {
    return currentSession;
  }
  if (restorePromise !== null) {
    return restorePromise;
  }
  if (hasRestoreAttempted) {
    return null;
  }

  hasRestoreAttempted = true;
  if (requestSessionRefresh === null) {
    return null;
  }
  const session = await requestSessionRefresh();
  return session;
}

/**
 * Force-refresh the access token even when an in-memory token exists.
 * Use this after the backend reports the current access token is expired.
 * @returns The refreshed auth session, or null when refresh is unavailable.
 */
export async function refreshSession(): Promise<AuthSession | null> {
  if (sessionRestorePrevented) {
    return null;
  }
  if (restorePromise !== null) {
    return restorePromise;
  }

  hasRestoreAttempted = true;
  if (requestSessionRefresh === null) {
    return null;
  }
  const session = await requestSessionRefresh();
  return session;
}
