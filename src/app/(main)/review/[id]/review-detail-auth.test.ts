import { describe, expect, it } from 'vitest';
import type { AuthSession } from '@/types/auth';
import {
  getReviewDetailCurrentUserId,
  hasReviewDetailUserScopedSession,
  isReviewViewerReady,
  resolveReviewDetailViewerContext,
} from './review-detail-auth';

function makeSession(tokenPayload: Record<string, unknown>, userId?: string): AuthSession {
  const payload = Buffer.from(JSON.stringify(tokenPayload), 'utf-8').toString('base64url');
  return {
    token: `header.${payload}.signature`,
    accessTokenExpire: 900,
    issuedAt: 1_700_000_000_000,
    ...(userId
      ? {
          user: {
            id: userId,
            phone: '17656192728',
            nickname: '测试用户',
          },
        }
      : {}),
  };
}

describe('review detail auth helpers', () => {
  it('treats a missing session as a guest viewer', () => {
    expect(resolveReviewDetailViewerContext(null, '2')).toEqual({
      currentUserId: '',
      viewerRole: 'guest',
    });
  });

  it('prefers the cached session user id when deciding owner state', () => {
    expect(resolveReviewDetailViewerContext(makeSession({ user_id: 7 }, '2'), '2')).toEqual({
      currentUserId: '2',
      viewerRole: 'owner',
    });
  });

  it('prefers the profile user id loaded from the profile module', () => {
    expect(
      resolveReviewDetailViewerContext(makeSession({ user_id: 7 }, '8'), '2', {
        id: '2',
      }),
    ).toEqual({
      currentUserId: '2',
      viewerRole: 'owner',
    });
  });

  it('falls back to numeric user_id from the access token payload', () => {
    expect(resolveReviewDetailViewerContext(makeSession({ user_id: 2 }), '2')).toEqual({
      currentUserId: '2',
      viewerRole: 'owner',
    });
  });

  it('falls back to common string id claims from the access token payload', () => {
    expect(getReviewDetailCurrentUserId(makeSession({ sub: '15' }))).toBe('15');
    expect(getReviewDetailCurrentUserId(makeSession({ userId: '16' }))).toBe('16');
    expect(getReviewDetailCurrentUserId(makeSession({ id: '17' }))).toBe('17');
  });

  it('keeps authenticated sessions without a readable id as non-owner users', () => {
    expect(resolveReviewDetailViewerContext(makeSession({ phone: '17656192728' }), '2')).toEqual({
      currentUserId: '',
      viewerRole: 'user',
    });
  });
});

describe('isReviewViewerReady', () => {
  it('treats a guest with no session as immediately ready', () => {
    expect(isReviewViewerReady(null)).toBe(true);
  });

  it('treats a session with a cached profile as ready', () => {
    expect(isReviewViewerReady(makeSession({ user_id: 2 }), { id: '2' })).toBe(true);
  });

  it('waits when a logged-in session has no cached profile yet', () => {
    expect(isReviewViewerReady(makeSession({ user_id: 2 }), null)).toBe(false);
  });
});

describe('hasReviewDetailUserScopedSession', () => {
  it('uses the cached session before restoring from cookie', async () => {
    const session = makeSession({ user_id: 2 });
    let restoreCalled = false;

    await expect(
      hasReviewDetailUserScopedSession(
        () => session,
        async () => {
          restoreCalled = true;
          await Promise.resolve();
          return null;
        },
      ),
    ).resolves.toBe(true);
    expect(restoreCalled).toBe(false);
  });

  it('restores a session for user-scoped detail refresh without profile data', async () => {
    await expect(
      hasReviewDetailUserScopedSession(
        () => null,
        async () => {
          await Promise.resolve();
          return makeSession({ user_id: 2 });
        },
      ),
    ).resolves.toBe(true);
  });

  it('keeps anonymous detail when no session can be restored', async () => {
    await expect(
      hasReviewDetailUserScopedSession(
        () => null,
        async () => {
          await Promise.resolve();
          return null;
        },
      ),
    ).resolves.toBe(false);
  });
});
