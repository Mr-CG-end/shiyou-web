import { appCopy } from '@/content/copy';
import type { StoreDetailData, StoreDetailReviewItem } from '@/content/mock/store-detail';
import type { AuthApiResult, AuthError } from '@/types/auth';
import { normalizeBackendAvatarUrl } from './avatar';
import { getBackendJson, putBackendJson } from './client';

const SHOP_DETAIL_ENDPOINT = '/api/v1/shop/detail';
// ⚠️ 评价列表必须以无斜杠结尾以防 301 重定向
const SHOP_REVIEWS_ENDPOINT = '/api/v1/reviews/shops';
const DEFAULT_STORE_COVER_URL = '/assets/defaults/default-store-cover.webp';

export type BackendShopDetail = {
  id: number;
  name: string;
  shopScope: number; // 1-校内，2-校外
  schoolId: number | null;
  internalShopType: number | null; // 1食堂 2商业店铺 3摊位 4其他；校外店铺可为空
  categories: string[] | null;
  address: string;
  locationNote: string | null;
  avgPrice: number | null;
  avgScore: number | null;
  effectiveReviewCount: number;
  hotIndex7d: number;
  status: number; // 1-上线，0-下线
  confirmStatus: number; // 1已确认 0待确认 2已驳回 3需补充 4已合并
  images: string[] | null;
  businessHours: string | null;
};

export type BackendShopReviewItemUser = {
  id: number;
  nickname: string;
  avatar?: string;
};

export type BackendShopReviewItemImage = {
  id: number;
  display_url?: string;
  sort_order: number;
  url?: string;
};

export type BackendShopReviewItemTag = {
  id: number;
  name: string;
};

export type BackendShopReviewItem = {
  id: number;
  user: BackendShopReviewItemUser | null;
  shop: { id: number; name: string } | null;
  content: string;
  overall_score: number;
  avg_price: number | null;
  images: BackendShopReviewItemImage[] | null;
  cover_image: string | null;
  tags: BackendShopReviewItemTag[] | null;
  verified_status: number; // 2 代表已验证
  like_count: number;
  comment_count: number;
  created_at: string;
};

export type BackendShopReviewResponse = {
  list: BackendShopReviewItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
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

function isBackendShopDetail(value: unknown): value is BackendShopDetail {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    typeof value.shopScope === 'number' &&
    (typeof value.internalShopType === 'number' || value.internalShopType === null) &&
    typeof value.address === 'string' &&
    typeof value.effectiveReviewCount === 'number' &&
    typeof value.status === 'number' &&
    typeof value.confirmStatus === 'number'
  );
}

function isBackendShopReviewItem(value: unknown): value is BackendShopReviewItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'number' &&
    typeof value.content === 'string' &&
    typeof value.overall_score === 'number' &&
    typeof value.verified_status === 'number' &&
    typeof value.like_count === 'number' &&
    typeof value.comment_count === 'number' &&
    typeof value.created_at === 'string'
  );
}

function resolveScopeLabel(scope: number, type: number | null): string {
  const scopePrefix = scope === 1 ? '校内' : '校外';
  if (scope !== 1) {
    return scopePrefix;
  }
  const typeMap: Record<number, string> = {
    1: '食堂',
    2: '商业店铺',
    3: '摊位',
    4: '其他',
  };
  const typeText = type === null ? '店铺' : (typeMap[type] ?? '店铺');
  return `${scopePrefix} · ${typeText}`;
}

function mapBackendShopDetail(detail: BackendShopDetail): StoreDetailData {
  const categoryStr = Array.isArray(detail.categories)
    ? detail.categories.filter((c) => typeof c === 'string' && c.length > 0).join(' · ')
    : '';

  const imageUrls = Array.isArray(detail.images) ? detail.images.filter(Boolean) : [];
  const primaryImageUrl = imageUrls[0] ?? DEFAULT_STORE_COVER_URL;
  const thumbnailUrls = imageUrls.length > 1 ? imageUrls.slice(1) : [];

  return {
    id: String(detail.id),
    name: detail.name,
    category: categoryStr,
    scopeLabel: resolveScopeLabel(detail.shopScope, detail.internalShopType),
    locationDescription: detail.locationNote ?? '',
    address: detail.address,
    rating: detail.avgScore,
    reviewsCount: detail.effectiveReviewCount,
    pricePerPerson: detail.avgPrice,
    openHours: detail.businessHours ?? '',
    verified: detail.confirmStatus === 1,
    primaryImageUrl,
    hasPrimaryImage: imageUrls.length > 0,
    thumbnailUrls,
    scoreOverview: {
      rating: detail.avgScore,
      reviewsCount: detail.effectiveReviewCount,
      verifiedPercent: null, // 店铺接口实测无此占比字段
    },
    info: {
      address: detail.address,
      openHours: detail.businessHours ?? '',
      category: categoryStr,
      locationDescription: detail.locationNote ?? '',
    },
    confirmStatus: detail.confirmStatus,
    shopScope: detail.shopScope,
    internalShopType: detail.internalShopType,
  };
}

function mapBackendShopReviewItem(item: BackendShopReviewItem): StoreDetailReviewItem {
  let imageUrls: string[] = [];
  if (Array.isArray(item.images)) {
    imageUrls = [...item.images]
      .toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((img) => img.display_url ?? img.url ?? '')
      .filter(Boolean);
  } else if (item.cover_image) {
    imageUrls = [item.cover_image];
  }

  const authorAvatarUrl = normalizeBackendAvatarUrl(item.user);

  return {
    id: String(item.id),
    authorName: item.user?.nickname ?? appCopy.reviewDetailPage.author.anonymousName,
    ...(authorAvatarUrl ? { authorAvatarUrl } : {}),
    publishedAt: item.created_at,
    verified: item.verified_status === 2,
    rating: item.overall_score,
    contentSummary: item.content,
    images: imageUrls,
    imagesTotalCount: imageUrls.length,
    metrics: {
      likes: item.like_count,
      comments: item.comment_count,
    },
  };
}

// 拉取店铺详情主体。
// 网络 / 格式异常或业务码非 200（且非 3101 不存在码）→ ok:false（页面 error）
// 店铺不存在 (code 3101) / 下线 (status !== 1) / 未审核 (confirmStatus !== 1) → ok:true, data:null（页面 unavailable）
export async function getStoreDetail(id: string): Promise<AuthApiResult<StoreDetailData | null>> {
  const result = await getBackendJson<unknown>(`${SHOP_DETAIL_ENDPOINT}/${encodeURIComponent(id)}`);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  const payload = result.data;
  if (payload.code === 3101) {
    return { ok: true, data: null };
  }

  if (payload.code !== 200) {
    return { ok: false, error: makeBackendError(payload.message) };
  }

  const detailData = payload.data;
  if (detailData === null) {
    return { ok: true, data: null };
  }

  if (!isBackendShopDetail(detailData)) {
    return makeUnknownError();
  }

  // 状态校验：status === 0（下线），或 confirmStatus 为 4（已合并）
  if (detailData.status === 0 || detailData.confirmStatus === 4) {
    return { ok: true, data: null };
  }

  return { ok: true, data: mapBackendShopDetail(detailData) };
}

// 拉取店铺评价列表（分页）
export async function getStoreReviews(
  shopId: string,
  params: { page: number; size: number },
): Promise<
  AuthApiResult<{
    list: StoreDetailReviewItem[];
    hasMore: boolean;
    total: number;
  }>
> {
  const query = `page=${params.page}&size=${params.size}`;
  const result = await getBackendJson<BackendShopReviewResponse>(
    `${SHOP_REVIEWS_ENDPOINT}/${encodeURIComponent(shopId)}?${query}`,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  const payload = result.data;
  if (payload.code !== 200) {
    return { ok: false, error: makeBackendError(payload.message) };
  }

  const listData = payload.data;
  if (listData === null || !Array.isArray(listData.list)) {
    return { ok: true, data: { list: [], hasMore: false, total: 0 } };
  }

  const mappedReviews = listData.list.filter(isBackendShopReviewItem).map(mapBackendShopReviewItem);

  const hasMore = listData.page < listData.total_page;

  return {
    ok: true,
    data: {
      list: mappedReviews,
      hasMore,
      total: listData.total,
    },
  };
}

export type StoreSupplementPayload = {
  address: string;
  longitude: number;
  latitude: number;
  locationNote: string;
  internalShopType: number;
  schoolName?: string;
  categories: string[];
};

export async function supplementStoreInfo(
  id: string,
  payload: StoreSupplementPayload,
): Promise<AuthApiResult<void>> {
  const body: Record<string, unknown> = {
    address: payload.address,
    longitude: payload.longitude,
    latitude: payload.latitude,
    locationNote: payload.locationNote,
    internalShopType: payload.internalShopType,
    categories: payload.categories,
  };
  if (payload.schoolName !== undefined) {
    body.schoolName = payload.schoolName;
  }

  const result = await putBackendJson<unknown>(
    `/api/v1/web/shop/pending/${encodeURIComponent(id)}/supplement`,
    body,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  const payloadData = result.data;
  if (payloadData.code !== 200) {
    return { ok: false, error: makeBackendError(payloadData.message) };
  }

  return { ok: true, data: undefined };
}
