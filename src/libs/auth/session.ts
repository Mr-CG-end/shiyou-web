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
const sessionClearListeners = new Set<() => void>();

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
  currentSession = session;
  hasRestoreAttempted = false;
}

export function subscribeSessionClear(listener: () => void): () => void {
  sessionClearListeners.add(listener);
  return () => {
    sessionClearListeners.delete(listener);
  };
}

/** Clear the in-memory auth session. HttpOnly Cookie cleanup must be handled by backend logout. */
export function clearSession(): void {
  currentSession = null;
  hasRestoreAttempted = false;
  for (const listener of sessionClearListeners) {
    listener();
  }
}

async function requestSessionRefresh(): Promise<AuthSession | null> {
  restorePromise = (async () => {
    const result = await refreshAuthToken({});
    if (!result.ok) {
      currentSession = null;
      return null;
    }

    const session: AuthSession = {
      token: result.data.token,
      accessTokenExpire: result.data.accessTokenExpire,
      issuedAt: Date.now(),
    };
    currentSession = session;
    return session;
  })();

  try {
    return await restorePromise;
  } finally {
    restorePromise = null;
  }
}

/**
 * Restore the access-token session through the backend refresh-token Cookie.
 * @returns The restored auth session, or null when refresh is unavailable.
 */
export async function restoreSession(): Promise<AuthSession | null> {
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
  const session = await requestSessionRefresh();
  return session;
}

/**
 * Force-refresh the access token even when an in-memory token exists.
 * Use this after the backend reports the current access token is expired.
 * @returns The refreshed auth session, or null when refresh is unavailable.
 */
export async function refreshSession(): Promise<AuthSession | null> {
  if (restorePromise !== null) {
    return restorePromise;
  }

  hasRestoreAttempted = true;
  const session = await requestSessionRefresh();
  return session;
}
