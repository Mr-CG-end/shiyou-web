// 店铺详情状态归一化与默认值。
//
// spec：docs/design/store-detail/ui-spec.md
// - status 与 unavailable 子态拆分
// - sheet 仅承载登录覆盖层
//
// 这里只做 SSR/CSR 共用的纯函数与常量，不引入 React 依赖，便于直接单测。

import type { StoreDetailData } from '@/content/mock/store-detail';

const DEFAULT_STORE_COVER_URL = '/assets/defaults/default-store-cover.webp';

export type StoreDetailStatus = 'loading' | 'normal' | 'empty_reviews' | 'unavailable' | 'error';
export type StoreDetailViewerRole = 'guest' | 'user';
export type StoreDetailSheet = 'login' | 'supplement';
export type StoreReviewPaginationFooterState = 'idle' | 'loading' | 'error' | 'end';

export function isBackendShopId(value: string): boolean {
  if (!/^\d+$/.test(value)) {
    return false;
  }
  const numericValue = Number(value);
  return Number.isSafeInteger(numericValue) && numericValue > 0;
}

export function parseStoreDetailStatus(value?: string): StoreDetailStatus | undefined {
  if (
    value === 'loading' ||
    value === 'normal' ||
    value === 'empty_reviews' ||
    value === 'unavailable' ||
    value === 'error'
  ) {
    return value;
  }
  return undefined;
}

export function parseStoreDetailViewerRole(value?: string): StoreDetailViewerRole | undefined {
  if (value === 'guest' || value === 'user') {
    return value;
  }
  return undefined;
}

export function parseStoreDetailSheet(value?: string): StoreDetailSheet | undefined {
  if (value === 'login' || value === 'supplement') {
    return value;
  }
  return undefined;
}

/**
 * 根据 mock 数据与可选的查询参数推导初始状态：
 * - 显式查询参数优先（用于设计稿状态预览）。
 * - 没查询参数时：mock 数据缺失 → unavailable，评价为空 → empty_reviews，否则 normal。
 * @param data 服务端注入的店铺详情数据，可能为空。
 * @param queryStatus 来自 ?status= 的状态显式覆盖。
 * @returns 推导出的初始状态。
 */
export function resolveStoreDetailStatus(
  data?: StoreDetailData,
  queryStatus?: StoreDetailStatus,
): StoreDetailStatus {
  if (!data && (queryStatus === 'normal' || queryStatus === 'empty_reviews' || !queryStatus)) {
    return 'unavailable';
  }
  if (queryStatus) {
    return queryStatus;
  }
  if (!data) {
    return 'unavailable';
  }
  if (data.reviewsCount === 0 || (data.reviews && data.reviews.length === 0)) {
    return 'empty_reviews';
  }
  return 'normal';
}

export function resolveStoreSupplementDetail(params: {
  detail: StoreDetailData | undefined;
  sheet: StoreDetailSheet | undefined;
  storeId: string;
}): StoreDetailData | undefined {
  if (params.detail) {
    return params.detail;
  }
  if (params.sheet !== 'supplement' || !isBackendShopId(params.storeId)) {
    return undefined;
  }
  return {
    id: params.storeId,
    name: '',
    category: '',
    scopeLabel: '',
    locationDescription: '',
    address: '',
    rating: null,
    reviewsCount: 0,
    pricePerPerson: null,
    openHours: '',
    verified: false,
    primaryImageUrl: DEFAULT_STORE_COVER_URL,
    thumbnailUrls: [],
    scoreOverview: {
      rating: null,
      reviewsCount: 0,
      verifiedPercent: null,
    },
    info: {},
    confirmStatus: 3,
    internalShopType: null,
  };
}

export function resolveStoreReviewPaginationFooterState(params: {
  hasMore: boolean;
  hasPaginationError: boolean;
  isLoadingMore: boolean;
  reviewsCount: number;
}): StoreReviewPaginationFooterState {
  if (params.isLoadingMore) {
    return 'loading';
  }
  if (params.hasPaginationError) {
    return 'error';
  }
  if (!params.hasMore && params.reviewsCount > 0) {
    return 'end';
  }
  return 'idle';
}

export function resolveStoreHeroImageUrl(params: {
  hasPrimaryImage?: boolean;
  primaryImageUrl: string;
  reviewImageUrls: string[];
}): string {
  if (params.hasPrimaryImage) {
    return params.primaryImageUrl;
  }
  return params.reviewImageUrls.find((url) => url.length > 0) ?? DEFAULT_STORE_COVER_URL;
}
