import type {
  ProfileDeleteResponse,
  ProfileLikedReviewItem,
  ProfileLikesResponse,
  ProfileOverview,
  ProfileReviewItem,
  ProfileReviewsResponse,
  ProfileUpdateInput,
  ProfileUser,
} from '@/types/profile';

const PROFILE_REVIEW_CATEGORY_KEYS = new Set<string>([
  'canteen',
  'campus-shop',
  'off-campus-shop',
  'delivery',
]);

async function requestJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = init ? await fetch(url, init) : await fetch(url);
  if (!response.ok) {
    throw new Error('Profile request failed');
  }
  const payload: unknown = await response.json();
  return payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isProfileUser(value: unknown): value is ProfileUser {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.nickname === 'string' &&
    typeof value.bio === 'string' &&
    typeof value.city === 'string' &&
    typeof value.joinDate === 'string' &&
    typeof value.avatar === 'string' &&
    typeof value.reviewsCount === 'number' &&
    typeof value.likesReceived === 'number' &&
    typeof value.likesGiven === 'number'
  );
}

function isProfileOverview(value: unknown): value is ProfileOverview {
  return isRecord(value) && isProfileUser(value.user) && isStringArray(value.avatarOptions);
}

function isProfileReviewImage(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.src === 'string' &&
    isOptionalString(value.altSuffix) &&
    isOptionalString(value.badge)
  );
}

function isProfileReviewAuthor(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.name === 'string' &&
    typeof value.avatar === 'string' &&
    isOptionalString(value.tag)
  );
}

function isProfileReviewCategory(value: unknown): value is ProfileReviewItem['categoryKey'] {
  return typeof value === 'string' && PROFILE_REVIEW_CATEGORY_KEYS.has(value);
}

function isProfileReviewItem(value: unknown): value is ProfileReviewItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.storeName === 'string' &&
    typeof value.storeType === 'string' &&
    typeof value.storeThumb === 'string' &&
    typeof value.distanceMeters === 'number' &&
    typeof value.verified === 'boolean' &&
    typeof value.rating === 'number' &&
    typeof value.pricePerPerson === 'string' &&
    typeof value.body === 'string' &&
    Array.isArray(value.images) &&
    value.images.every(isProfileReviewImage) &&
    isProfileReviewAuthor(value.author) &&
    typeof value.publishedAt === 'string' &&
    typeof value.likeCount === 'number' &&
    typeof value.commentCount === 'number' &&
    isStringArray(value.keyTags) &&
    isProfileReviewCategory(value.categoryKey)
  );
}

function isProfileReviewsResponse(value: unknown): value is ProfileReviewsResponse {
  return (
    isRecord(value) && Array.isArray(value.reviews) && value.reviews.every(isProfileReviewItem)
  );
}

function isProfileLikedReviewItem(value: unknown): value is ProfileLikedReviewItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.reviewId === 'string' &&
    typeof value.storeName === 'string' &&
    typeof value.authorName === 'string' &&
    typeof value.summary === 'string' &&
    typeof value.rating === 'number' &&
    isOptionalString(value.thumb) &&
    typeof value.likedAt === 'string' &&
    typeof value.likeCount === 'number' &&
    typeof value.dislikeCount === 'number' &&
    typeof value.commentCount === 'number' &&
    typeof value.viewCount === 'number'
  );
}

function isProfileLikesResponse(value: unknown): value is ProfileLikesResponse {
  return (
    isRecord(value) && Array.isArray(value.likes) && value.likes.every(isProfileLikedReviewItem)
  );
}

function isProfileDeleteResponse(value: unknown): value is ProfileDeleteResponse {
  return isRecord(value) && typeof value.deletedId === 'string';
}

function requireProfileOverview(value: unknown): ProfileOverview {
  if (!isProfileOverview(value)) {
    throw new Error('Profile response format invalid');
  }
  return value;
}

export async function getProfileOverview(): Promise<ProfileOverview> {
  const result = await requestJson('/api/profile');
  return requireProfileOverview(result);
}

export async function updateProfile(input: ProfileUpdateInput): Promise<ProfileOverview> {
  const result = await requestJson('/api/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireProfileOverview(result);
}

export async function getMyReviews(): Promise<ProfileReviewItem[]> {
  const result = await requestJson('/api/profile/reviews');
  if (!isProfileReviewsResponse(result)) {
    throw new Error('Profile reviews response format invalid');
  }
  return result.reviews;
}

export async function deleteMyReview(id: string): Promise<ProfileDeleteResponse> {
  const result = await requestJson(`/api/profile/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!isProfileDeleteResponse(result)) {
    throw new Error('Profile delete response format invalid');
  }
  return result;
}

export async function getMyLikedReviews(): Promise<ProfileLikedReviewItem[]> {
  const result = await requestJson('/api/profile/likes');
  if (!isProfileLikesResponse(result)) {
    throw new Error('Profile likes response format invalid');
  }
  return result.likes;
}

export async function unlikeReview(id: string): Promise<ProfileDeleteResponse> {
  const result = await requestJson(`/api/profile/likes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!isProfileDeleteResponse(result)) {
    throw new Error('Profile unlike response format invalid');
  }
  return result;
}
