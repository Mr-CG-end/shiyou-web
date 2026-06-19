import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import type { AuthApiResult } from '@/types/auth';
import { getCachedCurrentUser, resetCurrentUserCache } from '@/libs/auth/current-user';
import { queryKeys } from '@/libs/query/keys';
import type { ProfileUpdateInput, ProfileUser } from '@/types/profile';
import { saveProfileChanges, syncProfileCachesAfterSave } from './profile-edit-save';

describe('saveProfileChanges', () => {
  const profileInput: Required<ProfileUpdateInput> = {
    nickname: '新昵称',
    bio: '新的简介',
    city: '新乡',
  };

  it('uploads a pending avatar only as part of the save action', async () => {
    const pendingAvatar = new File(['avatar'], 'avatar.jpg', { type: 'image/jpeg' });
    const uploadAvatarRequest = vi.fn<() => Promise<AuthApiResult<string>>>().mockResolvedValue({
      ok: true,
      data: 'https://img/new-avatar.jpg',
    });
    const updateProfileRequest = vi
      .fn<() => Promise<AuthApiResult<true>>>()
      .mockResolvedValue({ ok: true, data: true });

    const result = await saveProfileChanges({
      pendingAvatarFile: pendingAvatar,
      profileInput,
      uploadAvatarRequest,
      updateProfileRequest,
    });

    expect(uploadAvatarRequest).toHaveBeenCalledWith(pendingAvatar);
    expect(updateProfileRequest).toHaveBeenCalledWith(profileInput);
    expect(uploadAvatarRequest.mock.invocationCallOrder[0]).toBeLessThan(
      updateProfileRequest.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(result).toEqual({ ok: true, data: { avatar: 'https://img/new-avatar.jpg' } });
  });

  it('skips avatar upload when the user did not pick a new avatar', async () => {
    const uploadAvatarRequest = vi.fn<() => Promise<AuthApiResult<string>>>();
    const updateProfileRequest = vi
      .fn<() => Promise<AuthApiResult<true>>>()
      .mockResolvedValue({ ok: true, data: true });

    const result = await saveProfileChanges({
      pendingAvatarFile: null,
      profileInput,
      uploadAvatarRequest,
      updateProfileRequest,
    });

    expect(uploadAvatarRequest).not.toHaveBeenCalled();
    expect(updateProfileRequest).toHaveBeenCalledWith(profileInput);
    expect(result).toEqual({ ok: true, data: {} });
  });

  it('keeps profile fields unsaved when pending avatar upload fails', async () => {
    const uploadAvatarRequest = vi.fn<() => Promise<AuthApiResult<string>>>().mockResolvedValue({
      ok: false,
      error: { code: 'network_error', message: '头像上传失败' },
    });
    const updateProfileRequest = vi.fn<() => Promise<AuthApiResult<true>>>();

    const result = await saveProfileChanges({
      pendingAvatarFile: new File(['avatar'], 'avatar.jpg', { type: 'image/jpeg' }),
      profileInput,
      uploadAvatarRequest,
      updateProfileRequest,
    });

    expect(updateProfileRequest).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: { code: 'network_error', message: '头像上传失败' },
    });
  });

  it('returns an update failure without changing shared profile state', async () => {
    resetCurrentUserCache();
    const updateProfileRequest = vi.fn<() => Promise<AuthApiResult<true>>>().mockResolvedValue({
      ok: false,
      error: { code: 'network_error', message: '资料保存失败' },
    });

    const result = await saveProfileChanges({
      pendingAvatarFile: null,
      profileInput,
      updateProfileRequest,
    });

    expect(result).toEqual({
      ok: false,
      error: { code: 'network_error', message: '资料保存失败' },
    });
    expect(getCachedCurrentUser()).toBeNull();
  });
});

describe('syncProfileCachesAfterSave', () => {
  const initialUser: ProfileUser = {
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

  it('writes the merged profile and invalidates author display caches', async () => {
    resetCurrentUserCache();
    const queryClient = new QueryClient();
    const reviewDetailKey = queryKeys.reviewDetail('1', 'guest');
    queryClient.setQueryData(reviewDetailKey, { id: '1' });

    const nextUser = await syncProfileCachesAfterSave({
      avatar: 'https://img/new-avatar.jpg',
      initialUser,
      profileInput: {
        nickname: '新昵称',
        bio: '新的简介',
        city: '郑州',
      },
      queryClient,
    });

    expect(nextUser).toEqual({
      ...initialUser,
      nickname: '新昵称',
      bio: '新的简介',
      city: '郑州',
      avatar: 'https://img/new-avatar.jpg',
    });
    expect(getCachedCurrentUser()).toEqual(nextUser);
    expect(queryClient.getQueryState(reviewDetailKey)?.isInvalidated).toBe(true);
  });

  it('keeps review caches valid when only bio and city change', async () => {
    resetCurrentUserCache();
    const queryClient = new QueryClient();
    const reviewDetailKey = queryKeys.reviewDetail('1', 'guest');
    queryClient.setQueryData(reviewDetailKey, { id: '1' });

    const nextUser = await syncProfileCachesAfterSave({
      initialUser,
      profileInput: {
        nickname: initialUser.nickname,
        bio: '新的简介',
        city: '郑州',
      },
      queryClient,
    });

    expect(getCachedCurrentUser()).toEqual(nextUser);
    expect(queryClient.getQueryState(reviewDetailKey)?.isInvalidated).toBe(false);
  });

  it('invalidates author display caches when only the avatar changes', async () => {
    resetCurrentUserCache();
    const queryClient = new QueryClient();
    const reviewDetailKey = queryKeys.reviewDetail('1', 'guest');
    queryClient.setQueryData(reviewDetailKey, { id: '1' });

    await syncProfileCachesAfterSave({
      avatar: 'https://img/new-avatar.jpg',
      initialUser,
      profileInput: {
        nickname: initialUser.nickname,
        bio: initialUser.bio,
        city: initialUser.city,
      },
      queryClient,
    });

    expect(queryClient.getQueryState(reviewDetailKey)?.isInvalidated).toBe(true);
  });

  it('keeps a successful profile update when author cache invalidation fails', async () => {
    resetCurrentUserCache();
    const queryClient = new QueryClient();
    vi.spyOn(queryClient, 'invalidateQueries').mockRejectedValue(
      new Error('cache invalidation failed'),
    );

    const nextUser = await syncProfileCachesAfterSave({
      initialUser,
      profileInput: {
        nickname: '新昵称',
        bio: '新的简介',
        city: '郑州',
      },
      queryClient,
    });

    expect(nextUser).toEqual({
      ...initialUser,
      nickname: '新昵称',
      bio: '新的简介',
      city: '郑州',
    });
    expect(getCachedCurrentUser()).toEqual(nextUser);
  });
});
