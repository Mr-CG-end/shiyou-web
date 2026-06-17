import type { AuthSession } from '@/types/auth';
import type { ProfileUser } from '@/types/profile';
import type { ReviewViewerRole } from '@/types/review-detail';

type ReviewDetailViewerContext = {
  currentUserId: string;
  viewerRole: ReviewViewerRole;
};

type ReviewDetailSessionReader = () => Pick<AuthSession, 'token'> | null | undefined;
type ReviewDetailSessionRestorer = () => Promise<Pick<AuthSession, 'token'> | null | undefined>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function parseJwtPayload(token: string): Record<string, unknown> | undefined {
  const [, payload] = token.split('.');
  if (!payload || typeof atob !== 'function') {
    return undefined;
  }

  try {
    const normalized = payload.replaceAll('-', '+').replaceAll('_', '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const parsed: unknown = JSON.parse(atob(padded));
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function normalizeId(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return undefined;
}

export function getReviewDetailCurrentUserId(
  session: Pick<AuthSession, 'token' | 'user'> | null | undefined,
  profile?: Pick<ProfileUser, 'id'> | null,
): string | undefined {
  const profileUserId = normalizeId(profile?.id);
  if (profileUserId) {
    return profileUserId;
  }

  if (!session) {
    return undefined;
  }

  const sessionUserId = normalizeId(session.user?.id);
  if (sessionUserId) {
    return sessionUserId;
  }

  const payload = parseJwtPayload(session.token);
  return (
    normalizeId(payload?.user_id) ??
    normalizeId(payload?.userId) ??
    normalizeId(payload?.id) ??
    normalizeId(payload?.sub)
  );
}

export function resolveReviewDetailViewerContext(
  session: Pick<AuthSession, 'token' | 'user'> | null | undefined,
  authorId: string | undefined,
  profile?: Pick<ProfileUser, 'id'> | null,
): ReviewDetailViewerContext {
  if (!session && !profile) {
    return { currentUserId: '', viewerRole: 'guest' };
  }

  const currentUserId = getReviewDetailCurrentUserId(session, profile) ?? '';
  return {
    currentUserId,
    viewerRole: currentUserId.length > 0 && currentUserId === authorId ? 'owner' : 'user',
  };
}

// 同步判定 viewer 身份是否已可确定：
// 无 session 必为游客（同步可知）；已缓存 profile 也已知。
// 仅"已登录但 profile 未缓存"需等待异步确认 owner 身份。
export function isReviewViewerReady(
  session: Pick<AuthSession, 'token' | 'user'> | null | undefined,
  cachedUser?: Pick<ProfileUser, 'id'> | null,
): boolean {
  return !session || (cachedUser !== null && cachedUser !== undefined);
}

export async function hasReviewDetailUserScopedSession(
  readSession: ReviewDetailSessionReader,
  restoreSession: ReviewDetailSessionRestorer,
): Promise<boolean> {
  if (readSession()) {
    return true;
  }

  return Boolean(await restoreSession());
}
