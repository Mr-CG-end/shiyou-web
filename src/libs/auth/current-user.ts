import { getProfile } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';
import { getSession, restoreSession, subscribeSessionClear } from './session';

let cachedCurrentUser: ProfileUser | null = null;
let currentUserPromise: Promise<ProfileUser | null> | null = null;

export function getCachedCurrentUser(): ProfileUser | null {
  return cachedCurrentUser;
}

export function resetCurrentUserCache(): void {
  cachedCurrentUser = null;
  currentUserPromise = null;
}

subscribeSessionClear(() => {
  resetCurrentUserCache();
});

export async function getCurrentUser(): Promise<ProfileUser | null> {
  if (cachedCurrentUser) {
    return cachedCurrentUser;
  }
  if (currentUserPromise) {
    return currentUserPromise;
  }

  currentUserPromise = (async () => {
    const session = getSession() ?? (await restoreSession());
    if (!session) {
      return null;
    }

    const profileResult = await getProfile();
    if (!profileResult.ok) {
      return null;
    }

    cachedCurrentUser = profileResult.data;
    return profileResult.data;
  })();

  try {
    return await currentUserPromise;
  } finally {
    currentUserPromise = null;
  }
}
