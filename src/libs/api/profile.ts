import { appCopy } from '@/content/copy';
import type { AuthApiResult, AuthError } from '@/types/auth';
import type { HomePagination, ReviewFeedItem } from '@/types/home';
import type { ProfileUpdateInput, ProfileUser } from '@/types/profile';
import { deleteBackendJson, getBackendJson, postBackendFormData, putBackendJson } from './client';
import { isBackendReviewListData, mapBackendPagination, mapBackendReviewToFeedItem } from './home';

const PROFILE_ENDPOINT = '/api/v1/users/profile';
const AVATAR_ENDPOINT = '/api/v1/users/avatar';
const MY_REVIEWS_ENDPOINT = '/api/v1/users/my_reviews';
const MY_LIKES_ENDPOINT = '/api/v1/users/my_likes';
const REVIEW_ENDPOINT = '/api/v1/reviews';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

export type ProfileReviewList = {
  items: ReviewFeedItem[];
  pagination: HomePagination;
};

type BackendProfile = {
  id: number;
  created_at: string;
  nickname: string;
  avatar: string;
  bio: string;
  city: string;
  like_count: number;
  receive_like_count: number;
  review_count: number;
};

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isBackendProfile(value: unknown): value is BackendProfile {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.created_at === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.avatar === 'string' &&
    typeof value.bio === 'string' &&
    typeof value.city === 'string' &&
    typeof value.like_count === 'number' &&
    typeof value.receive_like_count === 'number' &&
    typeof value.review_count === 'number'
  );
}

function formatJoinDate(createdAt: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(createdAt);
  if (!match?.[1] || !match[2]) {
    return '';
  }
  return appCopy.profilePage.joinDateTemplate(match[1], Number(match[2]));
}

function mapBackendProfile(data: BackendProfile): ProfileUser {
  return {
    id: String(data.id),
    nickname: data.nickname,
    avatar: data.avatar,
    bio: data.bio,
    city: data.city,
    joinDate: formatJoinDate(data.created_at),
    reviewsCount: data.review_count,
    likesReceived: data.receive_like_count,
    likesGiven: data.like_count,
  };
}

export async function getProfile(): Promise<AuthApiResult<ProfileUser>> {
  const result = await getBackendJson<unknown>(PROFILE_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendProfile(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: mapBackendProfile(result.data.data) };
}

export async function updateProfile(input: ProfileUpdateInput): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = {};
  if (input.nickname !== undefined) {
    body.nickname = input.nickname;
  }
  if (input.bio !== undefined) {
    body.bio = input.bio;
  }
  if (input.city !== undefined) {
    body.city = input.city;
  }

  const result = await putBackendJson<unknown>(PROFILE_ENDPOINT, body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: true };
}

export async function uploadAvatar(file: File): Promise<AuthApiResult<string>> {
  const formData = new FormData();
  formData.append('avatar', file);

  const result = await postBackendFormData<unknown>(AVATAR_ENDPOINT, formData);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  const { data } = result.data;
  if (isRecord(data) && typeof data.url === 'string' && data.url.length > 0) {
    return { ok: true, data: data.url };
  }
  return makeUnknownError();
}

function buildPagedEndpoint(base: string, page: number, size: number): string {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return `${base}?${params.toString()}`;
}

async function getReviewList(
  endpoint: string,
  page: number,
  size: number,
  options: { fallbackInteractionState?: ReviewFeedItem['interactionState'] } = {},
): Promise<AuthApiResult<ProfileReviewList>> {
  const result = await getBackendJson<unknown>(buildPagedEndpoint(endpoint, page, size));
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendReviewListData(result.data.data)) {
    return makeUnknownError();
  }
  const payload = result.data.data;
  return {
    ok: true,
    data: {
      items: payload.list.map((item) => mapBackendReviewToFeedItem(item, options)),
      pagination: mapBackendPagination(payload),
    },
  };
}

export async function getMyReviews(
  page = DEFAULT_PAGE,
  size = DEFAULT_PAGE_SIZE,
): Promise<AuthApiResult<ProfileReviewList>> {
  const result = await getReviewList(MY_REVIEWS_ENDPOINT, page, size);
  return result;
}

export async function getMyLikes(
  page = DEFAULT_PAGE,
  size = DEFAULT_PAGE_SIZE,
): Promise<AuthApiResult<ProfileReviewList>> {
  const result = await getReviewList(MY_LIKES_ENDPOINT, page, size, {
    fallbackInteractionState: 'liked',
  });
  return result;
}

export async function deleteMyReview(id: string): Promise<AuthApiResult<true>> {
  const result = await deleteBackendJson<unknown>(`${REVIEW_ENDPOINT}/${encodeURIComponent(id)}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: true };
}
