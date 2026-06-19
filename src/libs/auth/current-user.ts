import { getProfile } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';
import { getSession, restoreSession, subscribeSessionClear } from './session';

let cachedCurrentUser: ProfileUser | null = null;
let currentUserPromise: Promise<ProfileUser | null> | null = null;
let currentUserCacheVersion = 0;

export function getCachedCurrentUser(): ProfileUser | null {
  return cachedCurrentUser;
}

export function setCachedCurrentUser(user: ProfileUser): void {
  cachedCurrentUser = user;
  currentUserPromise = null;
  currentUserCacheVersion += 1;
}

export function resetCurrentUserCache(): void {
  cachedCurrentUser = null;
  currentUserPromise = null;
  currentUserCacheVersion += 1;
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

  const requestVersion = currentUserCacheVersion;
  const request = (async () => {
    const session = getSession() ?? (await restoreSession());
    if (requestVersion !== currentUserCacheVersion) {
      return cachedCurrentUser;
    }
    if (!session) {
      return null;
    }

    const profileResult = await getProfile();
    if (requestVersion !== currentUserCacheVersion) {
      return cachedCurrentUser;
    }
    if (!profileResult.ok) {
      return null;
    }

    cachedCurrentUser = profileResult.data;
    return profileResult.data;
  })();
  currentUserPromise = request;

  try {
    return await request;
  } finally {
    if (currentUserPromise === request) {
      currentUserPromise = null;
    }
  }
}
