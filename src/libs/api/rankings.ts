/**
 * 排行榜 API adapter（Rankings_API_Module）。
 *
 * 封装 `/api/v1/rankings/shops` 接口调用，将后端响应映射为前端消费 shape。
 * 参照 `home.ts` adapter 模式：类型守卫 → 字段清洗 → 映射 → 统一返回 `AuthApiResult`。
 */

import type { AuthApiResult, AuthError } from '@/types/auth';
import type {
  BackendRankingInfo,
  BackendRankingPageInfo,
  BackendReviewRankingData,
  BackendReviewRankingItem,
  BackendShopRankingData,
  BackendShopRankingItem,
  ReviewRankingItem,
  ReviewRankingPagination,
  ShopRankingItem,
  ShopRankingPagination,
} from '@/types/ranking';
import { getBackendJson } from './client';

const SHOP_RANKINGS_ENDPOINT = '/api/v1/rankings/shops';
const REVIEW_RANKINGS_ENDPOINT = '/api/v1/rankings/reviews';
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 10;

// ---------------------------------------------------------------------------
// 查询参数
// ---------------------------------------------------------------------------

export type ShopRankingQuery = {
  page?: number;
  size?: number;
};

/** 评价子类型：1=全站热门, 2=本周精选 */
export type ReviewSubTypeValue = 1 | 2;

export type ReviewRankingQuery = {
  page?: number;
  size?: number;
  reviewSubType: ReviewSubTypeValue;
};

// ---------------------------------------------------------------------------
// adapter 返回的聚合结果
// ---------------------------------------------------------------------------

export type ShopRankingResult = {
  items: ShopRankingItem[];
  pagination: ShopRankingPagination;
  rankingInfo: BackendRankingInfo;
};

export type ReviewRankingResult = {
  items: ReviewRankingItem[];
  pagination: ReviewRankingPagination;
  rankingInfo: BackendRankingInfo;
};

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function normalizePage(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : DEFAULT_PAGE;
}

function normalizePageSize(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_PAGE_SIZE
    ? value
    : DEFAULT_PAGE_SIZE;
}

// ---------------------------------------------------------------------------
// 类型守卫
// ---------------------------------------------------------------------------

function isBackendShopRankingItem(value: unknown): value is BackendShopRankingItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.rank === 'number' &&
    typeof value.score === 'number' &&
    typeof value.targetId === 'number' &&
    typeof value.targetName === 'string' &&
    typeof value.coverImage === 'string' &&
    typeof value.isVerified === 'boolean'
  );
}

function isBackendRankingInfo(value: unknown): value is BackendRankingInfo {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.rankingKey === 'string' &&
    typeof value.rankingName === 'string' &&
    typeof value.rankingType === 'number' &&
    typeof value.reviewSubType === 'number' &&
    typeof value.reviewSubTypeName === 'string' &&
    typeof value.calculatedAt === 'string'
  );
}

function isBackendRankingPageInfo(value: unknown): value is BackendRankingPageInfo {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.offset === 'number' &&
    typeof value.limit === 'number' &&
    typeof value.total === 'number' &&
    typeof value.visibleTotal === 'number' &&
    typeof value.maxVisible === 'number' &&
    typeof value.hasMore === 'boolean'
  );
}

function isBackendShopRankingData(value: unknown): value is BackendShopRankingData {
  if (!isRecord(value)) {
    return false;
  }
  return (
    isBackendRankingInfo(value.rankingInfo) &&
    isBackendRankingPageInfo(value.pageInfo) &&
    Array.isArray(value.list) &&
    value.list.every(isBackendShopRankingItem)
  );
}

function isBackendReviewRankingItem(value: unknown): value is BackendReviewRankingItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.rank === 'number' &&
    typeof value.score === 'number' &&
    typeof value.targetId === 'number' &&
    typeof value.targetName === 'string' &&
    typeof value.coverImage === 'string' &&
    typeof value.publishTimeText === 'string' &&
    typeof value.isVerified === 'boolean' &&
    typeof value.contentExcerpt === 'string' &&
    (value.likeCount === undefined || typeof value.likeCount === 'number') &&
    (value.commentCount === undefined || typeof value.commentCount === 'number') &&
    typeof value.viewCount === 'number'
  );
}

function isBackendReviewRankingData(value: unknown): value is BackendReviewRankingData {
  if (!isRecord(value)) {
    return false;
  }
  return (
    isBackendRankingInfo(value.rankingInfo) &&
    isBackendRankingPageInfo(value.pageInfo) &&
    Array.isArray(value.list) &&
    value.list.every(isBackendReviewRankingItem)
  );
}

// ---------------------------------------------------------------------------
// 映射
// ---------------------------------------------------------------------------

function mapShopRankingItem(item: BackendShopRankingItem): ShopRankingItem {
  return {
    id: String(item.targetId),
    rank: item.rank,
    name: item.targetName,
    finalScore: item.score,
    coverUrl: item.coverImage,
    isVerified: item.isVerified,
    ratingScore: item.ratingScore,
    shopTagText: item.shopTagText,
    addressText: item.addressText,
    perCapitaText: item.perCapitaText,
    reviewCount: item.reviewCount,
    labels: item.labels,
  };
}

function mapShopRankingPagination(pageInfo: BackendRankingPageInfo): ShopRankingPagination {
  return {
    total: pageInfo.total,
    hasMore: pageInfo.hasMore,
  };
}

function mapReviewRankingItem(item: BackendReviewRankingItem): ReviewRankingItem {
  return {
    id: String(item.targetId),
    rank: item.rank,
    storeName: item.targetName,
    coverUrl: item.coverImage,
    finalScore: item.score,
    timeAgo: item.publishTimeText,
    isVerified: item.isVerified,
    summary: item.contentExcerpt,
    likes: item.likeCount ?? 0,
    comments: item.commentCount ?? 0,
    views: item.viewCount,
    authorName: item.authorName,
  };
}

function mapReviewRankingPagination(pageInfo: BackendRankingPageInfo): ReviewRankingPagination {
  return {
    total: pageInfo.total,
    hasMore: pageInfo.hasMore,
  };
}

// ---------------------------------------------------------------------------
// 请求
// ---------------------------------------------------------------------------

function buildShopRankingsEndpoint(query: ShopRankingQuery): string {
  const params = new URLSearchParams({
    page: String(normalizePage(query.page)),
    size: String(normalizePageSize(query.size)),
  });
  return `${SHOP_RANKINGS_ENDPOINT}?${params.toString()}`;
}

export async function getShopRankings(
  query: ShopRankingQuery = {},
): Promise<AuthApiResult<ShopRankingResult>> {
  const result = await getBackendJson<BackendShopRankingData>(buildShopRankingsEndpoint(query));

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  if (result.data.data === null || !isBackendShopRankingData(result.data.data)) {
    return makeUnknownError();
  }

  const { data } = result.data;

  return {
    ok: true,
    data: {
      items: data.list.map(mapShopRankingItem),
      pagination: mapShopRankingPagination(data.pageInfo),
      rankingInfo: data.rankingInfo,
    },
  };
}

// ---------------------------------------------------------------------------
// 评价热度榜请求
// ---------------------------------------------------------------------------

function buildReviewRankingsEndpoint(query: ReviewRankingQuery): string {
  const params = new URLSearchParams({
    page: String(normalizePage(query.page)),
    size: String(normalizePageSize(query.size)),
    reviewSubType: String(query.reviewSubType),
  });
  return `${REVIEW_RANKINGS_ENDPOINT}?${params.toString()}`;
}

export async function getReviewRankings(
  query: ReviewRankingQuery,
): Promise<AuthApiResult<ReviewRankingResult>> {
  const result = await getBackendJson<BackendReviewRankingData>(buildReviewRankingsEndpoint(query));

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  if (result.data.data === null || !isBackendReviewRankingData(result.data.data)) {
    return makeUnknownError();
  }

  const { data } = result.data;

  return {
    ok: true,
    data: {
      items: data.list.map(mapReviewRankingItem),
      pagination: mapReviewRankingPagination(data.pageInfo),
      rankingInfo: data.rankingInfo,
    },
  };
}
