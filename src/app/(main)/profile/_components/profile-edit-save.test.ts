import { describe, expect, it, vi } from 'vitest';
import type { AuthApiResult } from '@/types/auth';
import type { ProfileUpdateInput } from '@/types/profile';
import { saveProfileChanges } from './profile-edit-save';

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
});
