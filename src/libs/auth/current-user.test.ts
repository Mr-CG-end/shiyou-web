import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getProfile } from '@/libs/api/profile';
import type { AuthSession } from '@/types/auth';
import type { ProfileUser } from '@/types/profile';
import {
  getCachedCurrentUser,
  getCurrentUser,
  resetCurrentUserCache,
  setCachedCurrentUser,
} from './current-user';
import { clearSession, setSession } from './session';

vi.mock('@/libs/api/profile', () => ({
  getProfile: vi.fn(),
}));

const getProfileMock = vi.mocked(getProfile);

const session: AuthSession = {
  token: 'access.token',
  accessTokenExpire: 900,
  issuedAt: 1_700_000_000_000,
};

const profile: ProfileUser = {
  id: '12',
  nickname: '惠琳',
  avatar: 'https://img/avatar.png',
  bio: '美食治愈一切',
  city: '新乡',
  joinDate: '2026 年 5 月加入',
  reviewsCount: 12,
  likesReceived: 128,
  likesGiven: 36,
};

describe('current user cache', () => {
  beforeEach(() => {
    clearSession();
    resetCurrentUserCache();
    getProfileMock.mockReset();
  });

  it('does not request the profile when no session can be restored', async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it('shares a single profile request and caches the current user', async () => {
    setSession(session);
    getProfileMock.mockResolvedValue({ ok: true, data: profile });

    const [first, second] = await Promise.all([getCurrentUser(), getCurrentUser()]);

    expect(first).toEqual(profile);
    expect(second).toEqual(profile);
    expect(getProfileMock).toHaveBeenCalledTimes(1);
    expect(getCachedCurrentUser()).toEqual(profile);
  });

  it('returns an explicitly cached user without requesting the profile', async () => {
    setCachedCurrentUser(profile);

    await expect(getCurrentUser()).resolves.toEqual(profile);
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it('does not let an earlier profile request overwrite an explicitly cached user', async () => {
    setSession(session);
    const profileRequest = Promise.withResolvers<{ data: ProfileUser; ok: true }>();
    getProfileMock.mockReturnValue(profileRequest.promise);
    const pendingUser = getCurrentUser();
    const updatedProfile = { ...profile, nickname: '新昵称' };

    setCachedCurrentUser(updatedProfile);
    profileRequest.resolve({ ok: true, data: profile });

    await expect(pendingUser).resolves.toEqual(updatedProfile);
    expect(getCachedCurrentUser()).toEqual(updatedProfile);
    await expect(getCurrentUser()).resolves.toEqual(updatedProfile);
    expect(getProfileMock).toHaveBeenCalledTimes(1);
  });

  it('returns null from an earlier profile request after the cache is reset', async () => {
    setSession(session);
    const profileRequest = Promise.withResolvers<{ data: ProfileUser; ok: true }>();
    getProfileMock.mockReturnValue(profileRequest.promise);
    const pendingUser = getCurrentUser();

    resetCurrentUserCache();
    profileRequest.resolve({ ok: true, data: profile });

    await expect(pendingUser).resolves.toBeNull();
    expect(getCachedCurrentUser()).toBeNull();
  });

  it('clears the cached user when the auth session is cleared', async () => {
    setSession(session);
    getProfileMock.mockResolvedValue({ ok: true, data: profile });

    await getCurrentUser();
    clearSession();

    expect(getCachedCurrentUser()).toBeNull();
  });
});
