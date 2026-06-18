import type { PublishStoreShopType } from '@/app/(main)/publish/publish-review-state';
import { detailToTagsShopType } from '@/app/(main)/publish/publish-review-state';
import type { AuthApiResult, AuthError } from '@/types/auth';
import type { HomePagination } from '@/types/home';
import type { SearchShopResult } from '@/types/search';
import { getBackendJson, postBackendFormData, postBackendJson } from './client';
import { mapBackendPagination } from './home';

const REVIEW_IMAGE_UPLOAD_ENDPOINT = '/api/v1/reviews/upload/review-images';
// 后端约定的 multipart 字段名（OAS：上传评价图片）。
const REVIEW_IMAGE_UPLOAD_FIELD = 'images';
const REVIEW_VOUCHER_UPLOAD_ENDPOINT = '/api/v1/reviews/upload/voucher';
const REVIEW_VOUCHER_UPLOAD_FIELD = 'voucher';
const REVIEWS_ENDPOINT = '/api/v1/reviews';
const PENDING_SHOP_ENDPOINT = '/api/v1/web/shop/pending';
const SCHOOLS_ENDPOINT = '/api/v1/web/schools';
const DISH_CATEGORIES_ENDPOINT = '/api/v1/web/dish-categories';
const APPLICABLE_TAGS_ENDPOINT = '/api/v1/web/tags/applicable';
const SHOP_DETAIL_ENDPOINT = '/api/v1/shop/detail';
const NEARBY_SHOPS_ENDPOINT = '/api/v1/web/shops/nearby';

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: makeBackendError(message) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// 免登录字典接口统一形状：data = [{id, name}]。
export type PublishNamedOption = { id: number; name: string };

type NearbyShopsQuery = {
  latitude: number;
  longitude: number;
  schoolId: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
};

type NearbyShopsResult = {
  shops: SearchShopResult[];
  pagination: HomePagination;
};

type BackendNearbyShopItem = {
  id: number;
  name: string;
  address: string;
  locationNote: string;
  cover_image: string;
  categories: string[];
  internalShopType: number;
  avgScore: number | null;
  effectiveReviewCount: number;
  distance: number;
};

type BackendNearbyShopsData = {
  list: BackendNearbyShopItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
};

function mapNamedOptions(data: unknown): PublishNamedOption[] {
  if (!Array.isArray(data)) {
    return [];
  }
  return data
    .filter(
      (item): item is { id: number; name: string } =>
        isRecord(item) && typeof item.id === 'number' && typeof item.name === 'string',
    )
    .map((item) => ({ id: item.id, name: item.name }));
}

function isBackendNearbyShopItem(value: unknown): value is BackendNearbyShopItem {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    typeof value.address === 'string' &&
    typeof value.locationNote === 'string' &&
    typeof value.cover_image === 'string' &&
    Array.isArray(value.categories) &&
    value.categories.every((category) => typeof category === 'string') &&
    typeof value.internalShopType === 'number' &&
    (typeof value.avgScore === 'number' || value.avgScore === null) &&
    typeof value.effectiveReviewCount === 'number' &&
    typeof value.distance === 'number'
  );
}

function isBackendNearbyShopsData(value: unknown): value is BackendNearbyShopsData {
  return (
    isRecord(value) &&
    Array.isArray(value.list) &&
    value.list.every(isBackendNearbyShopItem) &&
    typeof value.total === 'number' &&
    typeof value.page === 'number' &&
    typeof value.size === 'number' &&
    typeof value.total_page === 'number'
  );
}

function mapNearbyShopItem(item: BackendNearbyShopItem): SearchShopResult {
  return {
    id: String(item.id),
    name: item.name,
    thumb: item.cover_image,
    location: item.locationNote || item.address,
    rating: item.avgScore ?? 0,
    reviewCount: item.effectiveReviewCount,
    pricePerPerson: '',
  };
}

/**
 * 查看发布评价入口的附近店铺。新接口强制要求用户坐标和 schoolId。
 * @param query 经纬度、学校、分页与可选关键词。
 * @returns 适配到选店组件复用的店铺结果与分页信息。
 */
export async function getNearbyShops(
  query: NearbyShopsQuery,
): Promise<AuthApiResult<NearbyShopsResult>> {
  const params = new URLSearchParams({
    lat: String(query.latitude),
    lng: String(query.longitude),
    schoolId: String(query.schoolId),
  });
  if (query.keyword !== undefined) {
    params.set('keyword', query.keyword);
  }
  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }
  if (query.pageSize !== undefined) {
    params.set('size', String(query.pageSize));
  }

  const result = await getBackendJson<unknown>(`${NEARBY_SHOPS_ENDPOINT}?${params.toString()}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendNearbyShopsData(result.data.data)) {
    return makeUnknownError();
  }

  return {
    ok: true,
    data: {
      shops: result.data.data.list.map(mapNearbyShopItem),
      pagination: mapBackendPagination(result.data.data),
    },
  };
}

type BackendReviewImageUploadData = {
  image_assets?: unknown;
  urls?: unknown;
};

export type PublishUploadedAsset = {
  original_url: string;
  display_url: string;
};

function isPublishUploadedAsset(value: unknown): value is PublishUploadedAsset {
  return (
    isRecord(value) &&
    typeof value.original_url === 'string' &&
    value.original_url.length > 0 &&
    typeof value.display_url === 'string' &&
    value.display_url.length > 0
  );
}

function extractFirstImageAsset(
  data: BackendReviewImageUploadData | null,
): PublishUploadedAsset | undefined {
  if (!data) {
    return undefined;
  }
  if (Array.isArray(data.image_assets)) {
    const asset = data.image_assets.find(isPublishUploadedAsset);
    if (asset) {
      return asset;
    }
  }
  if (!Array.isArray(data.urls)) {
    return undefined;
  }
  const url = data.urls.find((item): item is string => typeof item === 'string' && item.length > 0);
  return url ? { original_url: url, display_url: url } : undefined;
}

/**
 * 上传单张评价图片（multipart/form-data，字段名 images）。
 * 后端转存对象存储后返回原图/展示图 asset；前端不在本地保留二进制。
 * @param file 用户选中的图片文件。
 * @returns 成功时返回图片 asset；失败时返回统一错误信封。
 */
export async function uploadReviewImage(file: File): Promise<AuthApiResult<PublishUploadedAsset>> {
  const formData = new FormData();
  formData.append(REVIEW_IMAGE_UPLOAD_FIELD, file);

  const result = await postBackendFormData<BackendReviewImageUploadData>(
    REVIEW_IMAGE_UPLOAD_ENDPOINT,
    formData,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: { code: 'unknown', message: result.data.message } };
  }

  const asset = extractFirstImageAsset(result.data.data);
  if (!asset) {
    return { ok: false, error: { code: 'unknown', message: '服务返回格式异常，请稍后重试' } };
  }
  return { ok: true, data: asset };
}

type BackendVoucherUploadData = {
  voucher_asset?: unknown;
  url?: unknown;
};

/**
 * 上传消费凭证（multipart/form-data，字段名 voucher）。
 * 仿 uploadReviewImage：成功取 data.voucher_asset。
 * @param file 用户选中的凭证图片文件。
 * @returns 成功时返回凭证 asset；失败时返回统一错误信封。
 */
export async function uploadVoucher(file: File): Promise<AuthApiResult<PublishUploadedAsset>> {
  const formData = new FormData();
  formData.append(REVIEW_VOUCHER_UPLOAD_FIELD, file);

  const result = await postBackendFormData<BackendVoucherUploadData>(
    REVIEW_VOUCHER_UPLOAD_ENDPOINT,
    formData,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const { data } = result.data;
  const asset = data?.voucher_asset;
  if (isPublishUploadedAsset(asset)) {
    return { ok: true, data: asset };
  }
  if (!data || typeof data.url !== 'string' || data.url.length === 0) {
    return makeUnknownError();
  }
  return { ok: true, data: { original_url: data.url, display_url: data.url } };
}

type SubmitReviewPayload = {
  shopId: number;
  content: string;
  tasteScore: number;
  priceScore: number;
  environmentScore: number;
  serviceScore: number;
  avgPrice?: number;
  imageAssets: PublishUploadedAsset[];
  tagIds: number[];
  dishCategoryIds: number[];
  voucherAsset?: PublishUploadedAsset;
};

type BackendSubmitReviewData = {
  reviewID?: unknown;
};

/**
 * 发布评价。区分网络错误 / 业务码非 200（透传 message 供重复/上限弹窗判定）。
 * 成功取 data.reviewID（注意大小写）。
 * @param payload 评价提交字段，已按驼峰命名；请求体按发布评价 OpenAPI 转为 snake_case。
 * @returns 成功时返回 reviewID 字符串；失败时返回统一错误信封（透传后端 message）。
 */
export async function submitReview(payload: SubmitReviewPayload): Promise<AuthApiResult<string>> {
  const body: Record<string, unknown> = {
    shop_id: payload.shopId,
    content: payload.content,
    taste_score: payload.tasteScore,
    price_score: payload.priceScore,
    environment_score: payload.environmentScore,
    service_score: payload.serviceScore,
    image_assets: payload.imageAssets,
    tag_ids: payload.tagIds,
    dish_category_ids: payload.dishCategoryIds,
  };
  if (payload.avgPrice !== undefined) {
    body.avg_price = payload.avgPrice;
  }
  if (payload.voucherAsset) {
    body.voucher_asset = payload.voucherAsset;
  }

  const result = await postBackendJson<BackendSubmitReviewData>(REVIEWS_ENDPOINT, body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const reviewId = result.data.data?.reviewID;
  if (typeof reviewId !== 'number' && typeof reviewId !== 'string') {
    return makeUnknownError();
  }
  return { ok: true, data: String(reviewId) };
}

export type CreatePendingShopPayload = {
  name: string;
  shopScope: 1 | 2;
  internalShopType: number;
  // 实测后端按 schoolId 查校（OAS schema 写 schoolName，但传 schoolName 会报 3001「学校不存在」）。
  // 故只传 schoolId（校内必填）；不要传 schoolName。
  schoolId?: number;
  categories: string[];
  address: string;
  locationNote: string;
  longitude: number;
  latitude: number;
};

type BackendCreatePendingShopData = {
  shopId?: unknown;
};

/**
 * 创建待确认店铺。校内传 schoolId（实测后端按 id 查校，传 schoolName 会 3001）。
 * internalShopType 为后端必填；locationNote 前端选填，空值按空字符串传递；校外不传 schoolId。成功取 data.shopId。
 * @param payload 待确认店铺字段，已按驼峰命名。
 * @returns 成功时返回新建店铺的 shopId（number）；失败时返回统一错误信封。
 */
export async function createPendingShop(
  payload: CreatePendingShopPayload,
): Promise<AuthApiResult<number>> {
  const body: Record<string, unknown> = {
    name: payload.name,
    shopScope: payload.shopScope,
    internalShopType: payload.internalShopType,
    categories: payload.categories,
    address: payload.address,
    locationNote: payload.locationNote.trim(),
    longitude: payload.longitude,
    latitude: payload.latitude,
  };
  if (payload.schoolId !== undefined) {
    body.schoolId = payload.schoolId;
  }

  const result = await postBackendJson<BackendCreatePendingShopData>(PENDING_SHOP_ENDPOINT, body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const shopId = result.data.data?.shopId;
  if (typeof shopId !== 'number') {
    return makeUnknownError();
  }
  return { ok: true, data: shopId };
}

/**
 * 拉取学校列表（免登录），data = [{id, name}]。
 * @returns 学校选项数组；失败时返回统一错误信封。
 */
export async function getSchools(): Promise<AuthApiResult<PublishNamedOption[]>> {
  const result = await getBackendJson<unknown>(SCHOOLS_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: mapNamedOptions(result.data.data) };
}

/**
 * 拉取菜品类别（免登录），data = [{id, name}]。
 * @returns 菜品类别选项数组；失败时返回统一错误信封。
 */
export async function getDishCategories(): Promise<AuthApiResult<PublishNamedOption[]>> {
  const result = await getBackendJson<unknown>(DISH_CATEGORIES_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: mapNamedOptions(result.data.data) };
}

// 防御式解析（契约疑点3）：优先扁平 data.tags[]，否则把分组对象拍平；统一产出 {id, name}[]。
function mapApplicableTags(data: unknown): PublishNamedOption[] {
  if (isRecord(data) && Array.isArray(data.tags)) {
    return mapNamedOptions(data.tags);
  }
  if (Array.isArray(data)) {
    return mapNamedOptions(data);
  }
  if (isRecord(data)) {
    // 分组对象：{taste:[], price_ratio:[], ...} → Object.values().flat()
    const flattened = Object.values(data).flat();
    return mapNamedOptions(flattened);
  }
  return [];
}

/**
 * 拉取按店铺类型推荐的标签（免登录），shopType 必填。
 * 防御式 mapper：兼容扁平 data.tags[] 与分组对象两种返回形状。
 * @param params shopType 必填；excludeIds 用于「换一批」去重；limit 可选；sessionId 可选。
 * @returns 标签选项数组；失败时返回统一错误信封。
 */
export async function getApplicableTags(params: {
  shopType: PublishStoreShopType;
  excludeIds?: number[];
  limit?: number;
  sessionId?: string;
}): Promise<AuthApiResult<PublishNamedOption[]>> {
  const query = new URLSearchParams({ shopType: String(params.shopType) });
  if (params.limit !== undefined) {
    query.set('limit', String(params.limit));
  }
  if (params.excludeIds && params.excludeIds.length > 0) {
    query.set('excludeIds', params.excludeIds.join(','));
  }
  if (params.sessionId) {
    query.set('sessionId', params.sessionId);
  }

  const result = await getBackendJson<unknown>(`${APPLICABLE_TAGS_ENDPOINT}?${query.toString()}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: mapApplicableTags(result.data.data) };
}

type PublishStoreDetailEnrichment = {
  scopeLabel: string;
  category: string;
  locationNote: string;
  tagsShopType: PublishStoreShopType;
};

type BackendPublishStoreDetail = {
  shopScope: number;
  internalShopType: number | null;
  categories: string[] | null;
  locationNote: string | null;
};

function resolveScopeLabel(scope: number, type: number | null): string {
  const scopePrefix = scope === 1 ? '校内' : '校外';
  if (scope !== 1) {
    return scopePrefix;
  }
  const typeMap: Record<number, string> = { 1: '食堂', 2: '商业店铺', 3: '摊位', 4: '其他' };
  const typeText = type === null ? '店铺' : (typeMap[type] ?? '店铺');
  return `${scopePrefix} · ${typeText}`;
}

function isBackendPublishStoreDetail(value: unknown): value is BackendPublishStoreDetail {
  return (
    isRecord(value) &&
    typeof value.shopScope === 'number' &&
    (typeof value.internalShopType === 'number' || value.internalShopType === null)
  );
}

/**
 * 拉取店铺详情中发布评价所需的补全字段（scope 标签 / 经营品类 / 位置说明 / 标签 shopType）。
 * 选店后用搜索结果占位进入主表单，再用本函数补全；失败时父组件可降级（仍可提交，标签按兜底 shopType）。
 * @param id 店铺 id。
 * @returns 补全字段；失败时返回统一错误信封。
 */
export async function getPublishStoreDetail(
  id: string,
): Promise<AuthApiResult<PublishStoreDetailEnrichment>> {
  const result = await getBackendJson<unknown>(`${SHOP_DETAIL_ENDPOINT}/${encodeURIComponent(id)}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  const detail = result.data.data;
  if (!isBackendPublishStoreDetail(detail)) {
    return makeUnknownError();
  }
  const category = Array.isArray(detail.categories)
    ? detail.categories.filter((c) => typeof c === 'string' && c.length > 0).join(' · ')
    : '';
  return {
    ok: true,
    data: {
      scopeLabel: resolveScopeLabel(detail.shopScope, detail.internalShopType),
      category,
      locationNote: detail.locationNote ?? '',
      tagsShopType: detailToTagsShopType(detail.shopScope, detail.internalShopType),
    },
  };
}
