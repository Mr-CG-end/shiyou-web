import type { AuthSession } from '@/types/auth';

/**
 * Temporary client-side session storage.
 *
 * 当前真实接口已接入，但 token 暂存在 localStorage 仅用于联调与登录态保持。
 * 任何 XSS 都能读取此处 token——**不要在生产环境沿用此实现**。
 *
 * TODO: 真实后端完全联调后评估是否从 localStorage 迁移到更安全的存储策略。
 */
const STORAGE_KEY = 'shiyou.auth.session';

/**
 * Determine whether the current execution is happening in a browser-like
 * environment with access to `window.localStorage`.
 * @returns True if both window and localStorage are available.
 */
function hasBrowserStorage(): boolean {
  return typeof window !== 'undefined' && window.localStorage !== undefined;
}

function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.token === 'string' &&
    typeof candidate.accessTokenExpire === 'number' &&
    typeof candidate.issuedAt === 'number' &&
    (candidate.user === undefined ||
      (typeof candidate.user.id === 'string' &&
        typeof candidate.user.phone === 'string' &&
        typeof candidate.user.nickname === 'string'))
  );
}

/**
 * Read the current auth session from local storage.
 * Returns null when running on the server, when no session is stored,
 * or when the stored value fails the basic shape check.
 * @returns The persisted session or null.
 */
export function getSession(): AuthSession | null {
  if (!hasBrowserStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    return isAuthSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Persist the auth session to local storage.
 * No-op when running on the server.
 * @param session Session payload to store.
 */
export function setSession(session: AuthSession): void {
  if (!hasBrowserStorage()) {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

/**
 * Remove the auth session from local storage.
 * No-op when running on the server.
 */
export function clearSession(): void {
  if (!hasBrowserStorage()) {
    return;
  }
  window.localStorage.removeItem(STORAGE_KEY);
}

export const SESSION_STORAGE_KEY = STORAGE_KEY;
