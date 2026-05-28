/**
 * Backend-shaped mock route for `POST /api/home/snapshot`.
 *
 * 仅导出 POST handler；不依赖任何后端服务、数据库、ORM 或外部 fetch。所有数据来源
 * 于仓库内的 mock 数据模块，并对每个请求保持幂等：相同入参组合下响应内容完全一致。
 *
 * 请求体清洗规则（按未提供处理 / 兜底）：
 * - `latitude` 必须是落在 `[-90, 90]` 的有限 `number`，否则按未提供处理；
 * - `longitude` 必须是落在 `[-180, 180]` 的有限 `number`，否则按未提供处理；
 * - `dish_category` 必须是具体 `ReviewCategoryKey` 集合中的字符串，否则按未提供处理；
 * - `page` 必须是 `>= 1` 的正整数，否则使用默认值 `1`；
 * - `page_size` 必须是 `>= 1` 的正整数，否则使用默认值 `20`；超过 `20` 截断为 `20`。
 *
 * 边界：本 mock 仅消费用户自身定位（`latitude` / `longitude`）与分类筛选，不涉及校园归属字段（Requirement 14.3）。
 */
import { homeRankedReviews, homeRankedStores, homeReviewFeed } from '@/content/mock/mobile-home';
import type { ReviewCategoryKey, ReviewFeedItem } from '@/types/home';

type BackendEnvelope<T> = {
  code: number;
  message: string;
  data: T;
};

function success<T>(data: T): BackendEnvelope<T> {
  return { code: 200, message: '成功', data };
}

type ConcreteReviewCategoryKey = Exclude<ReviewCategoryKey, 'overall'>;

const REVIEW_CATEGORY_KEYS: readonly ConcreteReviewCategoryKey[] = [
  'canteen',
  'gate-shop',
  'delivery',
  'tea-coffee',
  'late-night',
];

const LATITUDE_MIN = -90;
const LATITUDE_MAX = 90;
const LONGITUDE_MIN = -180;
const LONGITUDE_MAX = 180;
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 20;

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const raw: unknown = await request.json();
    return raw;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  // 上面的 type guard 已经把 `value` 收窄为 `object & { length?: never }`,这里
  // 通过 `Object.fromEntries(Object.entries(...))` 重新构造一个键名都为字符串的
  // 普通字典,避免 `as Record<string, unknown>` 的不安全类型断言。
  return Object.fromEntries(Object.entries(value));
}

function pickCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  if (value < min || value > max) {
    return null;
  }
  return value;
}

function pickCategory(value: unknown): ConcreteReviewCategoryKey | null {
  if (typeof value !== 'string') {
    return null;
  }
  // 用 `find` 而不是 `as` 断言:union 字面量数组在运行时仍是 string[],我们通过
  // `Array.prototype.find` 找回原始字面量元素来获得已收窄的 `ReviewCategoryKey` 类型。
  return REVIEW_CATEGORY_KEYS.find((key) => key === value) ?? null;
}

function pickPage(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1) {
    return value;
  }
  return DEFAULT_PAGE;
}

function pickPageSize(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1) {
    return Math.min(value, MAX_PAGE_SIZE);
  }
  return DEFAULT_PAGE_SIZE;
}

/**
 * 根据分类返回参与本次响应的 feed_items 全集，调用方再做分页切片。
 *
 * - `null`(缺失或非法)：返回所有分类的 feed_items，按 mock 数据自身定义的稳定顺序；
 * - 具体分类：按 `categoryKey === category` 过滤，保留原始顺序。
 * @param category 已清洗后的分类标识,`null` 表示走「全分类回退」。
 * @returns 该分类下参与本次响应的 feed_items 全集,顺序已确定。
 */
function getFeedItems(category: ConcreteReviewCategoryKey | null): ReviewFeedItem[] {
  if (category === null) {
    return homeReviewFeed;
  }
  return homeReviewFeed.filter((item) => item.categoryKey === category);
}

export async function POST(request: Request): Promise<Response> {
  const body = asRecord(await readJsonBody(request));

  const latitude = pickCoordinate(body.latitude, LATITUDE_MIN, LATITUDE_MAX);
  const longitude = pickCoordinate(body.longitude, LONGITUDE_MIN, LONGITUDE_MAX);
  const category = pickCategory(body.dish_category);
  const page = pickPage(body.page);
  const pageSize = pickPageSize(body.page_size);

  const hasCoordinates = latitude !== null && longitude !== null;
  const allItems = getFeedItems(category);
  const start = (page - 1) * pageSize;
  const feedItems = allItems.slice(start, start + pageSize);

  return Response.json(
    success({
      location_status: hasCoordinates ? 'located' : 'default',
      ranked_stores: homeRankedStores,
      ranked_reviews: homeRankedReviews,
      feed_items: feedItems,
      pagination: {
        page,
        page_size: pageSize,
        total: allItems.length,
        has_more: page * pageSize < allItems.length,
      },
    }),
  );
}
