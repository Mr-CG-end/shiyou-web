// 发布评价模块的状态机与查询参数解析。
//
// spec：docs/design/publish-review/ui-spec.md
// - step：storeSearch / pendingStore / reviewForm / success / pendingAudit
// - submitStatus：idle / confirming / submitting / success / pending_audit / error
// - voucherStatus：none / uploading / uploaded / failed
// - 顶层 sheet 仅承载 login / voucher / discard / confirmSubmit / duplicate / limit
//
// 这里只放 SSR/CSR 共用的纯函数与默认值，不引入 React 依赖，便于直接单测。

import type { PublishStoreScope } from '@/content/mock/publish-review';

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

export type PublishRatingDimension =
  | 'taste'
  | 'value'
  | 'service'
  | 'env'
  | 'packaging'
  | 'delivery'
  | 'cookSpeed'
  | 'hygiene';

/**
 * 不同店铺类型展示的评分维度集合。
 * - 校内食堂档口：口味、性价比、出餐速度、卫生感受。
 * - 校内便利店/咖啡奶茶等：口味、性价比、环境、卫生感受。
 * - 校外正餐：口味、性价比、服务态度、环境、卫生感受。
 * - 外卖/快餐：口味、性价比、包装、配送速度、卫生感受。
 * @param args 店铺范围、校内类型与经营品类，用于推导维度集合。
 * @returns 该店铺应展示的评分维度键名集合。
 */
export function getRatingDimensions(args: {
  scope: PublishStoreScope;
  campusType?: string;
  category?: string;
}): readonly PublishRatingDimension[] {
  const { scope, campusType, category } = args;
  if (scope === 'in') {
    if (campusType === '食堂档口') {
      return ['taste', 'value', 'cookSpeed', 'hygiene'];
    }
    return ['taste', 'value', 'env', 'hygiene'];
  }
  const c = (category ?? '').toLowerCase();
  if (c.includes('外卖') || c.includes('快餐') || c.includes('小吃')) {
    return ['taste', 'value', 'packaging', 'delivery', 'hygiene'];
  }
  // 默认按校外正餐处理。
  return ['taste', 'value', 'service', 'env', 'hygiene'];
}

export const PUBLISH_REVIEW_CONTENT_MIN = 10;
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
};

/**
 * 主表单是否满足提交前置条件：选了店铺、正文足够长、至少一个评分项、可选人均合法。
 * @param snapshot 主表单当前关键字段的快照。
 * @returns 是否可以触发发布前确认。
 */
export function isPublishMainFormReady(snapshot: PublishMainFormSnapshot): boolean {
  return (
    Boolean(snapshot.storeId) &&
    snapshot.contentLength >= PUBLISH_REVIEW_CONTENT_MIN &&
    snapshot.contentLength <= PUBLISH_REVIEW_CONTENT_MAX &&
    snapshot.ratingsCount > 0 &&
    snapshot.perCapitaValid
  );
}

export const PUBLISH_REVIEW_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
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
