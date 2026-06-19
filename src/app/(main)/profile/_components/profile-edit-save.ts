import type { QueryClient } from '@tanstack/react-query';
import { updateProfile, uploadAvatar } from '@/libs/api/profile';
import { setCachedCurrentUser } from '@/libs/auth/current-user';
import { invalidateProfileDisplayCaches } from '@/libs/query/review-cache';
import type { AuthApiResult } from '@/types/auth';
import type { ProfileUpdateInput, ProfileUser } from '@/types/profile';

type SaveProfileChangesInput = {
  pendingAvatarFile: File | null;
  profileInput: ProfileUpdateInput;
  uploadAvatarRequest?: typeof uploadAvatar;
  updateProfileRequest?: typeof updateProfile;
};

type SaveProfileChangesResult = {
  avatar?: string;
};

type SyncProfileCachesAfterSaveInput = {
  avatar?: string;
  initialUser: ProfileUser;
  profileInput: ProfileUpdateInput;
  queryClient: QueryClient;
};

export async function syncProfileCachesAfterSave({
  avatar,
  initialUser,
  profileInput,
  queryClient,
}: SyncProfileCachesAfterSaveInput): Promise<ProfileUser> {
  const nextUser = {
    ...initialUser,
    avatar: avatar ?? initialUser.avatar,
    bio: profileInput.bio ?? initialUser.bio,
    city: profileInput.city ?? initialUser.city,
    nickname: profileInput.nickname ?? initialUser.nickname,
  };

  setCachedCurrentUser(nextUser);
  if (nextUser.nickname !== initialUser.nickname || nextUser.avatar !== initialUser.avatar) {
    try {
      await invalidateProfileDisplayCaches(queryClient);
    } catch {
      // The profile API already succeeded. Cache maintenance must not change that result.
    }
  }

  return nextUser;
}

export async function saveProfileChanges({
  pendingAvatarFile,
  profileInput,
  uploadAvatarRequest = uploadAvatar,
  updateProfileRequest = updateProfile,
}: SaveProfileChangesInput): Promise<AuthApiResult<SaveProfileChangesResult>> {
  let avatar: string | undefined;

  if (pendingAvatarFile) {
    const avatarResult = await uploadAvatarRequest(pendingAvatarFile);
    if (!avatarResult.ok) {
      return avatarResult;
    }
    avatar = avatarResult.data;
  }

  const profileResult = await updateProfileRequest(profileInput);
  if (!profileResult.ok) {
    return profileResult;
  }

  return { ok: true, data: avatar ? { avatar } : {} };
}
