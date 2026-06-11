export const DEFAULT_AUTHOR_AVATAR = '/assets/defaults/default-avatar.webp';

type BackendAvatarUser =
  | {
      avatar?: string | null;
    }
  | null
  | undefined;

export function normalizeBackendAvatarUrl(user: BackendAvatarUser): string | undefined {
  const avatar = user?.avatar?.trim();
  return avatar && avatar.length > 0 ? avatar : undefined;
}

export function resolveBackendAvatarUrl(user: BackendAvatarUser): string {
  return normalizeBackendAvatarUrl(user) ?? DEFAULT_AUTHOR_AVATAR;
}
