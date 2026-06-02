import { updateProfile, uploadAvatar } from '@/libs/api/profile';
import type { AuthApiResult } from '@/types/auth';
import type { ProfileUpdateInput } from '@/types/profile';

type SaveProfileChangesInput = {
  pendingAvatarFile: File | null;
  profileInput: ProfileUpdateInput;
  uploadAvatarRequest?: typeof uploadAvatar;
  updateProfileRequest?: typeof updateProfile;
};

type SaveProfileChangesResult = {
  avatar?: string;
};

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
