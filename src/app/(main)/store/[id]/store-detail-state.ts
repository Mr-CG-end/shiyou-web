// 店铺详情状态归一化与默认值。
//
// spec：docs/design/store-detail/ui-spec.md
// - status 与 unavailable 子态拆分
// - sort 与 filters 正交并存
// - sheet 仅承载 login / reviewFilter 两种覆盖层
//
// 这里只做 SSR/CSR 共用的纯函数与常量，不引入 React 依赖，便于直接单测。

import type { StoreDetailData } from '@/content/mock/store-detail';

export type StoreDetailStatus = 'loading' | 'normal' | 'empty_reviews' | 'unavailable' | 'error';
export type StoreDetailViewerRole = 'guest' | 'user';
export type StoreDetailSheet = 'login' | 'reviewFilter';
export type StoreDetailSort = '综合' | '最新';
export type StoreDetailFilters = {
  hasImage: boolean;
  verifiedOnly: boolean;
};

export const STORE_DETAIL_DEFAULT_SORT: StoreDetailSort = '综合';
export const STORE_DETAIL_DEFAULT_FILTERS: StoreDetailFilters = {
  hasImage: false,
  verifiedOnly: false,
};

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
  if (value === 'login' || value === 'reviewFilter') {
    return value;
  }
  return undefined;
}

export function parseStoreDetailSort(value?: string): StoreDetailSort | undefined {
  if (value === '综合' || value === '最新') {
    return value;
  }
  return undefined;
}

function parseBooleanQueryFlag(value?: string): boolean {
  return value === '1' || value === 'true';
}

export function parseStoreDetailFilters(values: {
  hasImage?: string;
  verifiedOnly?: string;
}): StoreDetailFilters {
  return {
    hasImage: parseBooleanQueryFlag(values.hasImage),
    verifiedOnly: parseBooleanQueryFlag(values.verifiedOnly),
  };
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
  if (data.reviews.length === 0) {
    return 'empty_reviews';
  }
  return 'normal';
}

/**
 * 在评价数组上同步应用排序与筛选。
 * 仅服务于前台 mock 演示，真实数据应由服务端排序筛选；这里保留确定性以便直接单测。
 * 接入真实评价时间戳后，"最新"兜底排序应改为按 ISO 时间字段排序。
 * @param reviews 评价列表。
 * @param sort 排序模式：综合 / 最新。
 * @param filters 是否仅看有图 / 仅看已验证。
 * @returns 处理后的评价列表（不会修改入参）。
 */
export function applyStoreReviewSortAndFilters<
  T extends { verified: boolean; images: string[]; isLatest?: boolean },
>(reviews: readonly T[], sort: StoreDetailSort, filters: StoreDetailFilters): T[] {
  const filtered = reviews.filter((review) => {
    if (filters.hasImage && review.images.length === 0) {
      return false;
    }
    if (filters.verifiedOnly && !review.verified) {
      return false;
    }
    return true;
  });

  if (sort === '最新') {
    return filtered.toSorted((a, b) => Number(b.isLatest ?? false) - Number(a.isLatest ?? false));
  }
  return [...filtered];
}

export function areDefaultStoreReviewFilters(filters: StoreDetailFilters): boolean {
  return (
    filters.hasImage === STORE_DETAIL_DEFAULT_FILTERS.hasImage &&
    filters.verifiedOnly === STORE_DETAIL_DEFAULT_FILTERS.verifiedOnly
  );
}
