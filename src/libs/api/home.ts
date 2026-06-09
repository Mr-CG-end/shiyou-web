import { appCopy } from '@/content/copy';
import { homeRankedReviews, homeRankedStores } from '@/content/mock/mobile-home';
import type { AuthApiResult, AuthError } from '@/types/auth';
import type {
  HomePagination,
  HomeSnapshotQuery,
  HomeSnapshotResponse,
  ReviewCategoryKey,
  ReviewFeedItem,
} from '@/types/home';
import { resolveBackendAvatarUrl } from './avatar';
import { getBackendJson } from './client';

const HOME_REVIEWS_ENDPOINT = '/api/v1/reviews/';
const HOME_SNAPSHOT_DEFAULT_PAGE = 1;
const HOME_SNAPSHOT_DEFAULT_PAGE_SIZE = 20;
const HOME_SNAPSHOT_MAX_PAGE_SIZE = 20;

const REACTION_LIKED = 1;

const HOME_CATEGORY_INTERNAL_SHOP_TYPE: Record<Exclude<ReviewCategoryKey, 'overall'>, number> = {
  canteen: 1,
  'campus-shop': 2,
  'off-campus-shop': 3,
  delivery: 4,
};

type BackendReviewListData = {
  list?: unknown;
  total?: unknown;
  page?: unknown;
  size?: unknown;
  total_page?: unknown;
};

export type BackendReviewListPayload = {
  list: BackendReviewItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
};

type BackendReviewTag = {
  id: number;
  name: string;
};

type BackendReviewUser = {
  id: number;
  nickname: string;
  avatar?: string;
};

type BackendReviewImage = {
  id?: number;
  url: string;
  sort_order?: number;
};

type BackendReviewShop = {
  id: number;
  name: string;
  category?: string;
  address: string;
};

type BackendReviewItem = {
  id: number;
  user: BackendReviewUser | null;
  shop: BackendReviewShop | null;
  content: string;
  overall_score: number;
  avg_price: number;
  cover_image?: string;
  images?: BackendReviewImage[];
  tags?: BackendReviewTag[];
  verified_status: number;
  like_count: number;
  comment_count: number;
  created_at: string;
  user_reaction?: number | null;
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

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isBackendReviewTag(value: unknown): value is BackendReviewTag {
  return isRecord(value) && typeof value.id === 'number' && typeof value.name === 'string';
}

function isBackendReviewUser(value: unknown): value is BackendReviewUser {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.nickname === 'string' &&
    (value.avatar === undefined || typeof value.avatar === 'string')
  );
}

function isBackendReviewUserOrNull(value: unknown): value is BackendReviewItem['user'] {
  return value === null || isBackendReviewUser(value);
}

function isBackendReviewImage(value: unknown): value is BackendReviewImage {
  return (
    isRecord(value) &&
    (value.id === undefined || typeof value.id === 'number') &&
    typeof value.url === 'string' &&
    (value.sort_order === undefined || typeof value.sort_order === 'number')
  );
}

function isBackendReviewShop(value: unknown): value is BackendReviewShop {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    (value.category === undefined || typeof value.category === 'string') &&
    typeof value.address === 'string'
  );
}

function isOptionalBackendReaction(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'number';
}

function isOptionalBackendReviewImages(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every(isBackendReviewImage));
}

function isOptionalBackendReviewTags(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every(isBackendReviewTag));
}

function isBackendReviewItem(value: unknown): value is BackendReviewItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    isBackendReviewUserOrNull(value.user) &&
    (value.shop === null || isBackendReviewShop(value.shop)) &&
    typeof value.content === 'string' &&
    typeof value.overall_score === 'number' &&
    typeof value.avg_price === 'number' &&
    (value.cover_image === undefined || typeof value.cover_image === 'string') &&
    isOptionalBackendReviewImages(value.images) &&
    isOptionalBackendReviewTags(value.tags) &&
    typeof value.verified_status === 'number' &&
    typeof value.like_count === 'number' &&
    typeof value.comment_count === 'number' &&
    typeof value.created_at === 'string' &&
    isOptionalBackendReaction(value.user_reaction)
  );
}

export function isBackendReviewListData(value: unknown): value is BackendReviewListPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.list) &&
    value.list.every(isBackendReviewItem) &&
    typeof value.total === 'number' &&
    typeof value.page === 'number' &&
    typeof value.size === 'number' &&
    typeof value.total_page === 'number'
  );
}

function normalizePage(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : HOME_SNAPSHOT_DEFAULT_PAGE;
}

function normalizePageSize(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= HOME_SNAPSHOT_MAX_PAGE_SIZE
    ? value
    : HOME_SNAPSHOT_DEFAULT_PAGE_SIZE;
}

function getInternalShopType(category: ReviewCategoryKey | undefined): number | null {
  if (!category || category === 'overall') {
    return null;
  }
  return HOME_CATEGORY_INTERNAL_SHOP_TYPE[category];
}

function buildHomeReviewsEndpoint(query: HomeSnapshotQuery): string {
  const params = new URLSearchParams({
    page: String(normalizePage(query.page)),
    size: String(normalizePageSize(query.pageSize)),
  });

  if (isFiniteNumber(query.latitude)) {
    params.set('lat', String(query.latitude));
  }
  if (isFiniteNumber(query.longitude)) {
    params.set('lng', String(query.longitude));
  }
  if (isPositiveInteger(query.schoolId)) {
    params.set('schoolId', String(query.schoolId));
  }
  const internalShopType = getInternalShopType(query.dishCategory);
  if (internalShopType !== null) {
    params.set('internal_shop_type', String(internalShopType));
  }

  return `${HOME_REVIEWS_ENDPOINT}?${params.toString()}`;
}

function mapShopCategoryToFeedCategory(category?: string): Exclude<ReviewCategoryKey, 'overall'> {
  if (!category) {
    return 'off-campus-shop';
  }
  if (category.includes('食堂')) {
    return 'canteen';
  }
  if (category.includes('外卖')) {
    return 'delivery';
  }
  if (category.includes('校内') || category.includes('校园')) {
    return 'campus-shop';
  }
  return 'off-campus-shop';
}

function formatPublishedAt(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value);
  if (!match) {
    return value;
  }
  return `${match[2]}-${match[3]} ${match[4]}:${match[5]}`;
}

function mapReviewImages(images?: BackendReviewImage[]): ReviewFeedItem['images'] {
  if (!Array.isArray(images)) {
    return [];
  }

  return [...images]
    .toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((image) => image.url)
    .filter((url) => url.length > 0)
    .map((src) => ({ src }));
}

function mapReviewInteractionState(
  reaction: number | null | undefined,
): ReviewFeedItem['interactionState'] {
  if (reaction === REACTION_LIKED) {
    return 'liked';
  }
  return 'none';
}

export function mapBackendReviewToFeedItem(
  item: BackendReviewItem,
  options: { fallbackInteractionState?: ReviewFeedItem['interactionState'] } = {},
): ReviewFeedItem {
  const feedCopy = appCopy.homePage.feed;
  const images = mapReviewImages(item.images);
  const interactionState = mapReviewInteractionState(item.user_reaction);

  return {
    id: String(item.id),
    interactionState:
      interactionState === 'none'
        ? (options.fallbackInteractionState ?? interactionState)
        : interactionState,
    storeName: item.shop?.name ?? feedCopy.unknownStore,
    storeType: item.shop?.category ?? feedCopy.fallbackStoreType,
    storeThumb: item.cover_image && item.cover_image.length > 0 ? item.cover_image : '',
    verified: item.verified_status === 2,
    rating: item.overall_score,
    pricePerPerson: String(item.avg_price),
    body: item.content,
    images,
    author: {
      name: item.user?.nickname ?? feedCopy.anonymousAuthor,
      avatar: resolveBackendAvatarUrl(item.user),
    },
    publishedAt: formatPublishedAt(item.created_at),
    likeCount: item.like_count,
    commentCount: item.comment_count,
    keyTags: item.tags?.map((tag) => tag.name) ?? [],
    categoryKey: mapShopCategoryToFeedCategory(item.shop?.category),
  };
}

export function mapBackendPagination(data: {
  page: number;
  size: number;
  total: number;
  total_page: number;
}): HomePagination {
  return {
    page: data.page,
    pageSize: data.size,
    total: data.total,
    hasMore: data.page < data.total_page,
  };
}

function mapBackendReviewsData(
  data: unknown,
  query: HomeSnapshotQuery,
): HomeSnapshotResponse | null {
  if (!isBackendReviewListData(data)) {
    return null;
  }

  return {
    locationStatus:
      isFiniteNumber(query.latitude) && isFiniteNumber(query.longitude) ? 'located' : 'default',
    rankedStores: homeRankedStores,
    rankedReviews: homeRankedReviews,
    feedItems: data.list.map((item) => mapBackendReviewToFeedItem(item)),
    pagination: mapBackendPagination(data),
  };
}

export async function getHomeSnapshot(
  query: HomeSnapshotQuery = {},
): Promise<AuthApiResult<HomeSnapshotResponse>> {
  const result = await getBackendJson<BackendReviewListData>(buildHomeReviewsEndpoint(query));

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  if (result.data.data === null) {
    return makeUnknownError();
  }

  const mapped = mapBackendReviewsData(result.data.data, query);
  return mapped === null ? makeUnknownError() : { ok: true, data: mapped };
}
