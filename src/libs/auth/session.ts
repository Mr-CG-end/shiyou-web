import type { AuthSession } from '@/types/auth';
import { refreshAuthToken } from '@/libs/api/auth';

/**
 * Client-side access-token session cache.
 *
 * Refresh Token 由后端通过 HttpOnly Cookie 管理；前端只把短期
 * AccessToken 保存在内存里，避免把 token 持久化到 localStorage。
 */
let currentSession: AuthSession | null = null;
let restorePromise: Promise<AuthSession | null> | null = null;

/** Read the current in-memory auth session. */
export function getSession(): AuthSession | null {
  return currentSession;
}

/** Cache the latest short-lived access token in memory. */
export function setSession(session: AuthSession): void {
  currentSession = session;
}

/** Clear the in-memory auth session. HttpOnly Cookie cleanup must be handled by backend logout. */
export function clearSession(): void {
  currentSession = null;
}

/** Restore the access-token session through the backend refresh-token Cookie. */
export async function restoreSession(): Promise<AuthSession | null> {
  if (currentSession !== null) {
    return currentSession;
  }
  if (restorePromise !== null) {
    return restorePromise;
  }

  restorePromise = refreshAuthToken({}).then((result) => {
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
  });

  try {
    return await restorePromise;
  } finally {
    restorePromise = null;
  }
}
