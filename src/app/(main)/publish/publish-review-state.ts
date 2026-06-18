// 发布评价模块的状态机与查询参数解析。
//
// spec：docs/design/publish-review/ui-spec.md
// - step：storeSearch / pendingStore / reviewForm / success / pendingAudit
// - submitStatus：idle / confirming / submitting / success / pending_audit / error
// - voucherStatus：none / uploading / uploaded / failed
// - 顶层 sheet 仅承载 login / voucher / discard / confirmSubmit / duplicate / limit
//
// 这里只放 SSR/CSR 共用的纯函数与默认值，不引入 React 依赖，便于直接单测。

// 店铺校内/校外范围。原先放在已删除的 mock 文件，迁到这里集中管理。
type PublishStoreScope = 'in' | 'out';

// 待确认店铺的「店铺类型」固定四项（用户口径）：
// 1 食堂档口（校内）/ 2 校内店铺（校内）/ 3 校外店铺（校外）/ 4 外卖等等（校外）。
export type PublishStoreKind = 1 | 2 | 3 | 4;

// 主表单选中的店铺（搜索结果占位 + 详情补全）。
// name/address/rating/reviewCount 来自搜索结果；scopeLabel/category/locationNote/shopType 由详情补全。
export type PublishSelectedStore = {
  id: string;
  name: string;
  address: string;
  rating: number | null;
  reviewCount: number;
  scopeLabel?: string;
  category?: string;
  locationNote?: string;
  // 推荐标签接口需要的店铺类型（1..4）；详情缺失时由兜底值填充。
  tagsShopType: PublishStoreShopType;
  isPending: boolean;
};

export type PublishStep =
  | 'storeSearch'
  | 'pendingStore'
  | 'reviewForm'
  | 'success'
  | 'pendingAudit';

export type PublishViewerRole = 'guest' | 'user';

export type PublishSubmitStatus =
  | 'idle'
  | 'confirming'
  | 'submitting'
  | 'success'
  | 'pending_audit'
  | 'error';

export type PublishVoucherStatus = 'none' | 'uploading' | 'uploaded' | 'failed';

export type PublishSheet =
  | 'login'
  | 'voucher'
  | 'confirmSubmit'
  | 'duplicate'
  | 'limit'
  | 'discard';

export type PublishScopeFilter = 'all' | PublishStoreScope;
export type PublishReviewBackTarget = 'entry' | 'storeSearch';
type PublishReviewCleanBackAction =
  | { type: 'step'; step: 'reviewForm' | 'storeSearch' }
  | { type: 'route'; href: string };
export type PublishReviewBackAction =
  | PublishReviewCleanBackAction
  | { type: 'confirmDiscard'; action: PublishReviewCleanBackAction };

// 评分维度固定 4 项，与后端 taste_score / price_score / environment_score / service_score 一一对应。
export type PublishRatingDimension = 'taste' | 'value' | 'env' | 'service';

// 固定渲染顺序：口味、性价比、环境、服务态度。
export const PUBLISH_RATING_DIMENSIONS: readonly PublishRatingDimension[] = [
  'taste',
  'value',
  'env',
  'service',
];

// 推荐标签接口的店铺类型：1 食堂 / 2 商业店铺 / 3 摊位 / 4 校外（含外卖）。
export type PublishStoreShopType = 1 | 2 | 3 | 4;

// 校外店铺统一用 4 作为标签 shopType 的兜底值。
export const PUBLISH_TAGS_SHOP_TYPE_FALLBACK: PublishStoreShopType = 4;

/**
 * 店铺类型（storeKind）→ 校内/校外范围。1/2 校内，3/4 校外。
 * @param storeKind 待确认店铺的固定店铺类型。
 * @returns 'in'（校内）或 'out'（校外）。
 */
export function storeKindToScope(storeKind: PublishStoreKind): PublishStoreScope {
  return storeKind === 1 || storeKind === 2 ? 'in' : 'out';
}

/**
 * 店铺类型 → `/shop/pending` 的 shopScope（1 校内 / 2 校外）。
 * @param storeKind 待确认店铺的固定店铺类型。
 * @returns 1（校内）或 2（校外）。
 */
export function storeKindToShopScope(storeKind: PublishStoreKind): 1 | 2 {
  return storeKindToScope(storeKind) === 'in' ? 1 : 2;
}

/**
 * 店铺类型 → `/shop/pending` 的 internalShopType（后端必填）。
 * 1 食堂档口→1 食堂；2 校内店铺→2 商业店铺；3/4 校外场景→4 其他。
 * @param storeKind 待确认店铺的固定店铺类型。
 * @returns 后端要求的店铺内部类型。
 */
export function storeKindToInternalShopType(storeKind: PublishStoreKind): 1 | 2 | 4 {
  if (storeKind === 1) {
    return 1;
  }
  if (storeKind === 2) {
    return 2;
  }
  return 4;
}

/**
 * 店铺类型 → `/tags/applicable` 的 shopType。
 * 1→1（食堂）、2→2（校内商业店铺）、3/4→4（校外，含外卖）（⚠️ 外卖→4 为推断映射，需后端确认）。
 * @param storeKind 待确认店铺的固定店铺类型。
 * @returns 标签接口要求的店铺类型。
 */
export function storeKindToTagsShopType(storeKind: PublishStoreKind): PublishStoreShopType {
  if (storeKind === 1) {
    return 1;
  }
  if (storeKind === 2) {
    return 2;
  }
  return PUBLISH_TAGS_SHOP_TYPE_FALLBACK;
}

/**
 * 已有店铺（来自 `/shop/detail`）→ `/tags/applicable` 的 shopType。
 * 校外（shopScope=2）→4；校内（shopScope=1）按 internalShopType：1→1 / 2→2 / 3→3 / 其它（含 4/空）→兜底 2。
 * @param shopScope 店铺范围（1 校内 / 2 校外）。
 * @param internalShopType 校内类型（1 食堂 / 2 商业店铺 / 3 摊位 / 4 其他），校外可空。
 * @returns 标签接口要求的店铺类型。
 */
export function detailToTagsShopType(
  shopScope: number,
  internalShopType: number | null,
): PublishStoreShopType {
  if (shopScope !== 1) {
    return PUBLISH_TAGS_SHOP_TYPE_FALLBACK;
  }
  if (internalShopType === 1) {
    return 1;
  }
  if (internalShopType === 3) {
    return 3;
  }
  // 2（商业店铺）、4（其他）或空值统一兜底为 2（校内商业店铺）。
  return 2;
}

type PublishStoreDetailForSelection = {
  id: string;
  name: string;
  address: string;
  rating: number | null;
  reviewsCount: number;
  scopeLabel?: string;
  category?: string;
  locationDescription?: string;
  shopScope?: number;
  internalShopType?: number | null;
};

export function storeDetailToPublishSelectedStore(
  detail: PublishStoreDetailForSelection,
): PublishSelectedStore {
  const selectedStore: PublishSelectedStore = {
    id: detail.id,
    name: detail.name,
    address: detail.address,
    rating: detail.rating,
    reviewCount: detail.reviewsCount,
    tagsShopType: detailToTagsShopType(detail.shopScope ?? 2, detail.internalShopType ?? null),
    isPending: false,
  };

  if (detail.scopeLabel) {
    selectedStore.scopeLabel = detail.scopeLabel;
  }
  if (detail.category) {
    selectedStore.category = detail.category;
  }
  if (detail.locationDescription) {
    selectedStore.locationNote = detail.locationDescription;
  }

  return selectedStore;
}

// 正文仍需填写，但不再要求达到固定字数。
export const PUBLISH_REVIEW_CONTENT_MIN = 1;
export const PUBLISH_REVIEW_CONTENT_MAX = 500;
export const PUBLISH_REVIEW_IMAGE_MAX = 9;
export const PUBLISH_REVIEW_TAG_MAX = 5;
export const PUBLISH_PENDING_STORE_NAME_MIN = 2;
export const PUBLISH_PENDING_STORE_NAME_MAX = 30;
const PUBLISH_LOGIN_RETURN_TO_IGNORED_KEYS = ['viewer', 'sheet', 'status', 'voucher'] as const;

export function parsePublishStep(value?: string): PublishStep | undefined {
  if (
    value === 'storeSearch' ||
    value === 'pendingStore' ||
    value === 'reviewForm' ||
    value === 'success' ||
    value === 'pendingAudit'
  ) {
    return value;
  }
  return undefined;
}

export function resolveInitialPublishStep(value?: string): PublishStep {
  return parsePublishStep(value) ?? 'reviewForm';
}

export function shouldResetPendingStoreDraftOnEntry(initialStep: PublishStep): boolean {
  return initialStep === 'reviewForm';
}

export function parsePublishViewerRole(value?: string): PublishViewerRole | undefined {
  if (value === 'guest' || value === 'user') {
    return value;
  }
  return undefined;
}

export function parsePublishSheet(value?: string): PublishSheet | undefined {
  if (
    value === 'login' ||
    value === 'voucher' ||
    value === 'confirmSubmit' ||
    value === 'duplicate' ||
    value === 'limit' ||
    value === 'discard'
  ) {
    return value;
  }
  return undefined;
}

export function parsePublishScopeFilter(value?: string): PublishScopeFilter | undefined {
  if (value === 'all' || value === 'in' || value === 'out') {
    return value;
  }
  return undefined;
}

export function parsePublishSubmitStatus(value?: string): PublishSubmitStatus | undefined {
  if (
    value === 'idle' ||
    value === 'confirming' ||
    value === 'submitting' ||
    value === 'success' ||
    value === 'pending_audit' ||
    value === 'error'
  ) {
    return value;
  }
  return undefined;
}

export function buildPublishLoginReturnTo(search: string): string {
  const params = new URLSearchParams(search);
  for (const key of PUBLISH_LOGIN_RETURN_TO_IGNORED_KEYS) {
    params.delete(key);
  }
  const query = params.toString();
  return query ? `/publish?${query}` : '/publish';
}

type PublishReviewBackActionContext = {
  step: PublishStep;
  isDirty: boolean;
  selectedStoreId: string | undefined;
  isPendingStore: boolean;
  reviewFormBackTarget: PublishReviewBackTarget;
};

type PublishReviewCleanBackActionContext = Omit<PublishReviewBackActionContext, 'isDirty'>;

function resolvePublishReviewCleanBackAction(
  context: PublishReviewCleanBackActionContext,
): PublishReviewCleanBackAction {
  if (context.step === 'pendingStore') {
    return { step: 'storeSearch', type: 'step' };
  }

  if (context.step === 'storeSearch') {
    return { step: 'reviewForm', type: 'step' };
  }

  if (context.step === 'reviewForm' && context.reviewFormBackTarget === 'storeSearch') {
    return { step: 'storeSearch', type: 'step' };
  }

  if (context.selectedStoreId && !context.isPendingStore) {
    return { href: `/store/${context.selectedStoreId}`, type: 'route' };
  }

  return { href: '/', type: 'route' };
}

export function resolvePublishReviewBackAction(
  context: PublishReviewBackActionContext,
): PublishReviewBackAction {
  return resolvePublishReviewCleanBackAction(context);
}

export function resolvePublishReviewBackTargetAfterStoreSelection(
  _currentTarget: PublishReviewBackTarget,
): PublishReviewBackTarget {
  return 'storeSearch';
}

export function resolvePublishBackToStoreHref(context: {
  selectedStoreId: string | undefined;
  isPendingStore: boolean;
  createdPendingStoreId: string | null | undefined;
}): string {
  if (context.isPendingStore) {
    return context.createdPendingStoreId ? `/store/${context.createdPendingStoreId}` : '/';
  }
  return context.selectedStoreId ? `/store/${context.selectedStoreId}` : '/';
}

type PublishContentValidation =
  | { ok: true; length: number }
  | { ok: false; reason: 'too_short' | 'too_long'; length: number }; /**
 * 校验评价正文长度。
 * 长度按 codepoint 统计，避免 emoji 长度被错误计入两位。
 * @param value 用户输入的评价正文。
 * @returns 含 length 的校验结果；不合法时附带 reason。
 */
export function validatePublishContent(value: string): PublishContentValidation {
  // for...of 在 string 上按 codepoint 迭代，等价于 Array.from(value).length
  // 但避免触发 prefer-spread / prefer-destructuring 互相冲突的两条 lint 规则。
  let length = 0;
  for (const _char of value) {
    length += 1;
  }
  if (length < PUBLISH_REVIEW_CONTENT_MIN) {
    return { ok: false, reason: 'too_short', length };
  }
  if (length > PUBLISH_REVIEW_CONTENT_MAX) {
    return { ok: false, reason: 'too_long', length };
  }
  return { ok: true, length };
}

/**
 * 校验人均消费是否为正整数。
 * 空字符串视为「未填写」（合法）；非数字、负数、零或带小数点视为非法。
 * @param value 输入框原始字符串。
 * @returns 是否合法的简单校验结果。
 */
export function validatePublishPerCapita(value: string): { ok: boolean } {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false };
  }
  const num = Number(trimmed);
  return { ok: Number.isFinite(num) && num > 0 };
}

type PublishMainFormSnapshot = {
  storeId: string | undefined;
  contentLength: number;
  ratingsCount: number;
  perCapitaValid: boolean;
  hasUnresolvedImageUpload: boolean;
  hasUnresolvedVoucherUpload: boolean;
};

type PublishUploadBlockersSnapshot = {
  imageStatuses: readonly ('uploading' | 'uploaded' | 'failed')[];
  voucherStatus: PublishVoucherStatus;
  hasVoucherAsset: boolean;
};

export function resolvePublishUploadBlockers(
  snapshot: PublishUploadBlockersSnapshot,
): Pick<PublishMainFormSnapshot, 'hasUnresolvedImageUpload' | 'hasUnresolvedVoucherUpload'> {
  return {
    hasUnresolvedImageUpload: snapshot.imageStatuses.some((status) => status !== 'uploaded'),
    hasUnresolvedVoucherUpload:
      snapshot.voucherStatus === 'uploading' ||
      snapshot.voucherStatus === 'failed' ||
      (snapshot.voucherStatus === 'uploaded' && !snapshot.hasVoucherAsset),
  };
}

/**
 * 主表单是否满足提交前置条件：必填项合法，且配图与凭证上传均已处理完成。
 * @param snapshot 主表单当前关键字段的快照。
 * @returns 是否可以触发发布前确认。
 */
export function isPublishMainFormReady(snapshot: PublishMainFormSnapshot): boolean {
  return (
    Boolean(snapshot.storeId) &&
    snapshot.contentLength >= PUBLISH_REVIEW_CONTENT_MIN &&
    snapshot.contentLength <= PUBLISH_REVIEW_CONTENT_MAX &&
    snapshot.ratingsCount === PUBLISH_RATING_DIMENSIONS.length &&
    snapshot.perCapitaValid &&
    !snapshot.hasUnresolvedImageUpload &&
    !snapshot.hasUnresolvedVoucherUpload
  );
}

export const PUBLISH_REVIEW_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PUBLISH_REVIEW_IMAGE_SOURCE_MAX_BYTES = 20 * 1024 * 1024;
const PUBLISH_REVIEW_IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/webp'] as const;

/**
 * 校验图片：拦截不支持格式或超过 5MB；通过则放行。
 * 仅前端预校验，最终大小限制以服务端为准。
 * @param file 选中的文件对象（只看 type 与 size）。
 * @returns 是否合法及失败原因。
 */
export function validatePublishImage(file: { type: string; size: number }): {
  ok: boolean;
  reason?: 'format' | 'size';
} {
  // 用元组成员的字符串字面量类型 .some 来判断，避免 unsafe type assertion。
  const accepted = PUBLISH_REVIEW_IMAGE_ACCEPT.some((mime) => mime === file.type);
  if (!accepted) {
    return { ok: false, reason: 'format' };
  }
  if (file.size > PUBLISH_REVIEW_IMAGE_MAX_BYTES) {
    return { ok: false, reason: 'size' };
  }
  return { ok: true };
}
