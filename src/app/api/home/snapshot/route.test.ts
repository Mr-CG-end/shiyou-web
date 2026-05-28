import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { homeReviewFeed } from '@/content/mock/mobile-home';
import type { ReviewCategoryKey } from '@/types/home';
import { POST } from './route';

const VALID_CATEGORIES: readonly ReviewCategoryKey[] = [
  'overall',
  'canteen',
  'gate-shop',
  'delivery',
  'tea-coffee',
  'late-night',
];

const NON_AGGREGATE_CATEGORIES: readonly ReviewCategoryKey[] = [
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
const MAX_PAGE_SIZE = 20;
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

type EnvelopeResponseBody = {
  code: number;
  message: string;
  data: {
    location_status: 'located' | 'default';
    ranked_stores: unknown[];
    ranked_reviews: unknown[];
    feed_items: { id: string; categoryKey: string; likeCount: number; commentCount: number }[];
    pagination: {
      page: number;
      page_size: number;
      total: number;
      has_more: boolean;
    };
  };
};

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/home/snapshot', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

function isEnvelopeResponseBody(value: unknown): value is EnvelopeResponseBody {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as { code?: unknown; message?: unknown; data?: unknown };
  return (
    typeof record.code === 'number' &&
    typeof record.message === 'string' &&
    record.data !== null &&
    typeof record.data === 'object'
  );
}

async function readJson(response: Response): Promise<EnvelopeResponseBody> {
  // `response.json()` 返回 `any`;先落 `unknown`,再用结构守卫窄化到目标类型,
  // 满足 ultracite `no-unsafe-type-assertion` 对「显式 unknown → 目标」的要求。
  const payload: unknown = await response.json();
  if (!isEnvelopeResponseBody(payload)) {
    throw new Error('home snapshot response should be a JSON envelope');
  }
  return payload;
}

async function callRoute(body: Record<string, unknown>): Promise<EnvelopeResponseBody> {
  return readJson(await POST(makeRequest(body)));
}

function isValidCoordinate(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function expectedPageSize(input: unknown): number {
  if (typeof input === 'number' && Number.isInteger(input) && input >= 1) {
    return Math.min(input, MAX_PAGE_SIZE);
  }
  return DEFAULT_PAGE_SIZE;
}

function expectedPage(input: unknown): number {
  if (typeof input === 'number' && Number.isInteger(input) && input >= 1) {
    return input;
  }
  return DEFAULT_PAGE;
}

// Arbitrary helpers
const anyJsonValueArb = fc.oneof(
  fc.double(),
  fc.integer(),
  fc.string(),
  fc.boolean(),
  fc.constant(null),
);

const validLatitudeArb = fc.double({
  min: LATITUDE_MIN,
  max: LATITUDE_MAX,
  noNaN: true,
  noDefaultInfinity: true,
});

const validLongitudeArb = fc.double({
  min: LONGITUDE_MIN,
  max: LONGITUDE_MAX,
  noNaN: true,
  noDefaultInfinity: true,
});

const validCategoryArb = fc.constantFrom(...VALID_CATEGORIES);
const nonAggregateCategoryArb = fc.constantFrom(...NON_AGGREGATE_CATEGORIES);
const validPageArb = fc.integer({ min: 1, max: 100 });
const validPageSizeArb = fc.integer({ min: 1, max: MAX_PAGE_SIZE });

const validBodyArb = fc.record(
  {
    latitude: validLatitudeArb,
    longitude: validLongitudeArb,
    dish_category: validCategoryArb,
    page: validPageArb,
    page_size: validPageSizeArb,
  },
  { requiredKeys: ['page', 'page_size'] },
);

describe('home snapshot mock route', () => {
  // ---------------------------------------------------------------------------
  // 单元测试
  // ---------------------------------------------------------------------------
  it('returns a location-aware paginated home snapshot without school inputs', async () => {
    const response = await POST(
      makeRequest({
        latitude: 35.303_241,
        longitude: 113.926_682,
        dish_category: 'canteen',
        page: 1,
        page_size: 1,
      }),
    );

    const result = await readJson(response);

    expect(JSON.stringify(result)).not.toContain('school');
    expect(result).toMatchObject({
      code: 200,
      message: '成功',
      data: {
        location_status: 'located',
        pagination: {
          page: 1,
          page_size: 1,
          has_more: true,
        },
      },
    });
    expect(result).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          feed_items: expect.arrayContaining([expect.objectContaining({ categoryKey: 'canteen' })]),
        }),
      }),
    );
  });

  it('uses the default location status when coordinates are missing', async () => {
    const response = await POST(
      makeRequest({
        dish_category: 'overall',
        page: 1,
        page_size: 20,
      }),
    );

    const result = await readJson(response);
    expect(JSON.stringify(result)).not.toContain('school');
    expect(result).toMatchObject({
      code: 200,
      data: { location_status: 'default' },
    });
  });

  it.each([
    { label: 'negative page', body: { page: -3, page_size: 5 } },
    { label: 'zero page', body: { page: 0, page_size: 5 } },
    { label: 'string page', body: { page: '2', page_size: 5 } },
    { label: 'float page', body: { page: 1.5, page_size: 5 } },
  ])('falls back to page=1 when page is invalid ($label)', async ({ body }) => {
    const result = await callRoute(body);
    expect(result.data.pagination.page).toBe(DEFAULT_PAGE);
  });

  it.each([
    { label: 'negative page_size', body: { page: 1, page_size: -3 } },
    { label: 'zero page_size', body: { page: 1, page_size: 0 } },
    { label: 'string page_size', body: { page: 1, page_size: '10' } },
    { label: 'float page_size', body: { page: 1, page_size: 5.5 } },
  ])('falls back to page_size=20 when page_size is invalid ($label)', async ({ body }) => {
    const result = await callRoute(body);
    expect(result.data.pagination.page_size).toBe(DEFAULT_PAGE_SIZE);
  });

  it('truncates page_size greater than 20 to 20', async () => {
    const result = await callRoute({ page: 1, page_size: 99 });

    expect(result.data.pagination.page_size).toBe(MAX_PAGE_SIZE);
    expect(result.data.feed_items.length).toBeLessThanOrEqual(MAX_PAGE_SIZE);
  });

  it('preserves the natural mock order for the overall category', async () => {
    const result = await callRoute({
      dish_category: 'overall',
      page: 1,
      page_size: 20,
    });

    const ids = result.data.feed_items.map((item) => item.id);
    expect(ids).toEqual(homeReviewFeed.map((item) => item.id));
  });

  it.each(['hot', 'latest'])(
    'treats legacy aggregate category %s as an unfiltered feed',
    async (legacyCategory) => {
      const result = await callRoute({
        dish_category: legacyCategory,
        page: 1,
        page_size: 20,
      });

      const ids = result.data.feed_items.map((item) => item.id);
      expect(ids).toEqual(homeReviewFeed.map((item) => item.id));
    },
  );

  // ---------------------------------------------------------------------------
  // Property-based tests
  // ---------------------------------------------------------------------------

  // Property 1: location_status 与坐标存在性等价
  // **Validates: Requirements 1.2, 3.5, 3.6**
  it('Property 1: location_status equals located iff latitude and longitude are finite numbers in range', async () => {
    await fc.assert(
      fc.asyncProperty(anyJsonValueArb, anyJsonValueArb, async (latitude, longitude) => {
        const result = await callRoute({
          latitude,
          longitude,
          page: 1,
          page_size: 20,
        });

        // After JSON round-trip, NaN / Infinity become null. The route's
        // `pickCoordinate` accepts only finite numbers in range; JSON-null
        // and any other non-number value are rejected.
        const latOk = isValidCoordinate(latitude, LATITUDE_MIN, LATITUDE_MAX);
        const lngOk = isValidCoordinate(longitude, LONGITUDE_MIN, LONGITUDE_MAX);
        const expected = latOk && lngOk ? 'located' : 'default';

        expect(result.data.location_status).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });

  // Property 6: 请求体 round-trip
  // **Validates: Requirements 3.2, 3.3, 3.4, 4.2**
  it('Property 6: any valid Home_Snapshot_Body returns an HTTP 200 envelope', async () => {
    await fc.assert(
      fc.asyncProperty(validBodyArb, async (body) => {
        const response = await POST(makeRequest(body));
        const payload = await readJson(response);

        expect(response.status).toBe(200);
        expect(payload.code).toBe(200);
        expect(typeof payload.message).toBe('string');
        expect(payload.data).toBeTypeOf('object');
        expect(payload.data).not.toBeNull();
        // Requirement 14.3 / 3.4: response must not leak school fields.
        expect(JSON.stringify(payload)).not.toContain('school');
      }),
      { numRuns: 100 },
    );
  });

  // Property 7: hasMore 与 page * pageSize < total 等价
  // **Validates: Requirements 3.8, 4.5**
  it('Property 7: pagination.has_more === (page * page_size < total)', async () => {
    await fc.assert(
      fc.asyncProperty(
        validPageArb,
        validPageSizeArb,
        fc.option(validCategoryArb, { nil: undefined }),
        async (page, pageSize, category) => {
          const body: Record<string, unknown> = { page, page_size: pageSize };
          if (category !== undefined) {
            body.dish_category = category;
          }
          const result = await callRoute(body);
          const { page: p, page_size: ps, total, has_more } = result.data.pagination;

          expect(has_more).toBe(p * ps < total);
        },
      ),
      { numRuns: 100 },
    );
  });

  // Property 8: page_size 上限截断
  // **Validates: Requirements 3.9**
  it('Property 8: pagination.page_size equals Math.min(input.page_size, 20) for positive integers, else 20', async () => {
    await fc.assert(
      fc.asyncProperty(anyJsonValueArb, async (pageSizeInput) => {
        const result = await callRoute({ page: 1, page_size: pageSizeInput });
        expect(result.data.pagination.page_size).toBe(expectedPageSize(pageSizeInput));
        expect(result.data.pagination.page).toBe(expectedPage(1));
      }),
      { numRuns: 100 },
    );
  });

  // Property 9: mock route 幂等
  // **Validates: Requirements 3.10, 10.5**
  it('Property 9: same body produces deeply equal responses across calls', async () => {
    await fc.assert(
      fc.asyncProperty(validBodyArb, async (body) => {
        const first = await callRoute(body);
        const second = await callRoute(body);
        expect(second).toEqual(first);
      }),
      { numRuns: 100 },
    );
  });

  // Property 10: 合法分类时 feedItems 全属于该分类，榜单不受影响
  // **Validates: Requirements 3.7**
  it('Property 10: non-aggregate category filters feed_items and leaves rankings unchanged', async () => {
    const baseline = await callRoute({ page: 1, page_size: 20 });

    await fc.assert(
      fc.asyncProperty(
        nonAggregateCategoryArb,
        validPageArb,
        validPageSizeArb,
        async (category, page, pageSize) => {
          const result = await callRoute({
            dish_category: category,
            page,
            page_size: pageSize,
          });

          // feedItems 全属于该分类
          for (const item of result.data.feed_items) {
            expect(item.categoryKey).toBe(category);
          }

          // 榜单与「未提供分类」时返回的榜单深相等
          expect(result.data.ranked_stores).toEqual(baseline.data.ranked_stores);
          expect(result.data.ranked_reviews).toEqual(baseline.data.ranked_reviews);
        },
      ),
      { numRuns: 100 },
    );
  });

  // Property 11: 缺失或非法分类时 feedItems 跨多分类
  // **Validates: Requirements 3.12**
  it('Property 11: missing or invalid dish_category yields feed_items spanning at least two distinct categories', async () => {
    // 「缺失」用 `'__missing__'` 字符串哨兵替代 `undefined`,转换时再过滤掉,避免触发
    // `unicorn/no-useless-undefined`。
    const invalidCategoryArb = fc.oneof(
      fc.constant('__missing__' as const),
      fc.constant(null),
      fc.constant(''),
      fc
        .string({ minLength: 1, maxLength: 16 })
        .filter((s) => s !== '__missing__' && !(VALID_CATEGORIES as readonly string[]).includes(s)),
      fc.integer(),
      fc.boolean(),
    );

    await fc.assert(
      fc.asyncProperty(invalidCategoryArb, async (dishCategory) => {
        const body: Record<string, unknown> = { page: 1, page_size: 20 };
        if (dishCategory !== '__missing__') {
          // 哨兵 `'__missing__'` 表示「在请求体中省略 dish_category」,其它取值
          // (包括 null、空串、非法字符串、整数、布尔)都作为非法分类透传给 mock route。
          body.dish_category = dishCategory;
        }
        const result = await callRoute(body);
        const distinctKeys = new Set(result.data.feed_items.map((item) => item.categoryKey));
        expect(distinctKeys.size).toBeGreaterThanOrEqual(2);
      }),
      { numRuns: 100 },
    );
  });
});
