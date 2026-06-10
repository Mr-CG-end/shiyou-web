import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { homeRankedReviews, homeRankedStores } from '@/content/mock/mobile-home';
import { getHomeSnapshot } from './home';

const fetchMock = vi.fn<typeof fetch>();
const DEFAULT_AUTHOR_AVATAR = '/assets/defaults/default-avatar.webp';

const backendReview = {
  id: 2,
  user: {
    id: 2,
    nickname: '用户小红',
  },
  shop: {
    id: 3,
    name: '紫荆园川菜馆',
    category: '川菜',
    address: '北京市海淀区中关村北大街12号',
  },
  content: '川菜很正宗，麻辣适中，价格也划算！推荐水煮鱼。',
  overall_score: 4.7,
  taste_score: 4.8,
  price_score: 4.5,
  environment_score: 4.6,
  service_score: 4.5,
  avg_price: 65,
  cover_image: 'http://img/review-cover.webp',
  images: [
    { id: 2, url: 'http://img/review-b.webp', sort_order: 2 },
    { id: 1, url: 'http://img/review-a.webp', sort_order: 1 },
  ],
  tags: [
    { id: 4, name: '环境不错' },
    { id: 5, name: '会再来' },
    { id: 6, name: '价格实惠' },
  ],
  verified_status: 2,
  like_count: 890,
  dislike_count: 20,
  comment_count: 120,
  view_count: 3500,
  created_at: '2026-05-25 08:18:32',
  user_reaction: null,
  comments: [],
};

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function backendReviewsResponse(overrides: Record<string, unknown> = {}): Response {
  return backendResponse({
    code: 200,
    message: '成功',
    data: {
      list: [backendReview],
      total: 41,
      page: 2,
      size: 20,
      total_page: 3,
      hot_score_version: 2,
      ...overrides,
    },
  });
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

function requestMethodAt(callIndex = 0): string | undefined {
  return fetchMock.mock.calls[callIndex]?.[1]?.method;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('home API adapter', () => {
  it('gets the real reviews feed endpoint and maps it to the home snapshot shape', async () => {
    fetchMock.mockResolvedValueOnce(backendReviewsResponse());

    const result = await getHomeSnapshot({
      schoolId: 4,
      latitude: 35.303_241,
      longitude: 113.926_682,
      dishCategory: 'overall',
      page: 2,
      pageSize: 20,
    });

    const requestUrl = requestUrlAt();
    expect(requestMethodAt()).toBe('GET');
    expect(requestUrl.pathname).toBe('/api/v1/reviews/');
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      page: '2',
      size: '20',
      lat: '35.303241',
      lng: '113.926682',
      schoolId: '4',
    });
    expect(requestUrl.search).not.toContain('dish_category');
    expect(requestUrl.search).not.toContain('internal_shop_type');
    expect(requestUrl.search).not.toContain('page_size');

    expect(result).toEqual({
      ok: true,
      data: {
        locationStatus: 'located',
        rankedStores: homeRankedStores,
        rankedReviews: homeRankedReviews,
        feedItems: [
          {
            id: '2',
            interactionState: 'none',
            storeName: '紫荆园川菜馆',
            storeType: '川菜',
            storeThumb: 'http://img/review-cover.webp',
            verified: true,
            rating: 4.7,
            pricePerPerson: '65',
            body: '川菜很正宗，麻辣适中，价格也划算！推荐水煮鱼。',
            images: [{ src: 'http://img/review-a.webp' }, { src: 'http://img/review-b.webp' }],
            author: {
              name: '用户小红',
              avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
              avatar: '/assets/defaults/default-avatar.webp',
            },
            publishedAt: '05-25 08:18',
            likeCount: 890,
            commentCount: 120,
            keyTags: ['环境不错', '会再来', '价格实惠'],
            categoryKey: 'off-campus-shop',
          },
        ],
        pagination: {
          page: 2,
          pageSize: 20,
          total: 41,
          hasMore: true,
        },
      },
    });
  });

  it.each([
    ['1', 'canteen'],
    ['2', 'campus-shop'],
    ['3', 'off-campus-shop'],
    ['4', 'delivery'],
  ] as const)(
    'sends internal_shop_type=%s for the %s home category filter',
    async (internalShopType, dishCategory) => {
      fetchMock.mockResolvedValueOnce(backendReviewsResponse());

      await getHomeSnapshot({ dishCategory, schoolId: 4 });

      const requestUrl = requestUrlAt();
      expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
        page: '1',
        size: '20',
        schoolId: '4',
        internal_shop_type: internalShopType,
      });
    },
  );

  it('normalizes invalid coordinates and pagination before calling the backend', async () => {
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [],
        total: 0,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({
      schoolId: 4,
      latitude: Number.NaN,
      longitude: Number.POSITIVE_INFINITY,
      page: 0,
      pageSize: 99,
    });

    const requestUrl = requestUrlAt();
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      page: '1',
      size: '20',
      schoolId: '4',
    });
    expect(result).toEqual({
      ok: true,
      data: {
        locationStatus: 'default',
        rankedStores: homeRankedStores,
        rankedReviews: homeRankedReviews,
        feedItems: [],
        pagination: {
          page: 1,
          pageSize: 20,
          total: 0,
          hasMore: false,
        },
      },
    });
  });

  it('sends schoolId for the home school context without sending school names', async () => {
    fetchMock.mockResolvedValueOnce(backendReviewsResponse());

    await getHomeSnapshot({ schoolId: 4, page: 1, pageSize: 20 });

    const requestUrl = requestUrlAt();
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      page: '1',
      size: '20',
      schoolId: '4',
    });
    expect(requestUrl.search).not.toContain('schoolName');
    expect(requestUrl.search).not.toContain('school_id');
  });

  it('accepts current backend reviews when tags or images are omitted', async () => {
    const reviewWithoutOptionalFields = {
      ...backendReview,
      tags: undefined,
      cover_image: undefined,
      images: undefined,
    };
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [reviewWithoutOptionalFields],
        total: 1,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({ schoolId: 4 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.feedItems).toHaveLength(1);
    expect(result.data.feedItems[0]).toMatchObject({
      images: [],
      keyTags: [],
      storeThumb: '',
    });
  });

  it('accepts current backend reviews when user and shop category are omitted', async () => {
    const {
      dislike_count: _dislike_count,
      environment_score: _environment_score,
      price_score: _price_score,
      service_score: _service_score,
      taste_score: _taste_score,
      view_count: _view_count,
      ...reviewWithoutRemovedFields
    } = backendReview;
    const { category: _category, ...shopWithoutRemovedFields } = backendReview.shop;
    const currentBackendReview = {
      ...reviewWithoutRemovedFields,
      user: null,
      shop: shopWithoutRemovedFields,
    };
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [currentBackendReview],
        total: 1,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({ schoolId: 4 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.feedItems).toHaveLength(1);
    expect(result.data.feedItems[0]).toMatchObject({
      author: {
        name: '匿名食友',
      },
      categoryKey: 'off-campus-shop',
      storeType: '校园美食',
    });
  });

  it('accepts a review with a null shop (my_reviews) and falls back to the unknown-store name', async () => {
    const reviewWithoutShop = { ...backendReview, shop: null };
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [reviewWithoutShop],
        total: 1,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({ schoolId: 4 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.feedItems).toHaveLength(1);
    expect(result.data.feedItems[0]).toMatchObject({
      storeName: '未知店铺',
      storeType: '校园美食',
      categoryKey: 'off-campus-shop',
    });
  });

  it('maps the real author avatar and non-null user_reaction', async () => {
    const reviewWithAvatar = {
      ...backendReview,
      user: {
        id: 2,
        nickname: '用户小红',
        avatar: 'https://192.168.10.7:9000/users-avatar/avatars/21/a.png',
      },
      user_reaction: 1,
    };
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [reviewWithAvatar],
        total: 1,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({ schoolId: 4 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.feedItems[0]?.author.avatar).toBe(
      'https://192.168.10.7:9000/users-avatar/avatars/21/a.png',
    );
    expect(result.data.feedItems[0]?.interactionState).toBe('liked');
  });

  it('falls back to the default author avatar when the backend avatar is empty', async () => {
    const reviewWithEmptyAvatar = {
      ...backendReview,
      user: {
        id: 2,
        nickname: '用户小红',
        avatar: '',
      },
    };
    fetchMock.mockResolvedValueOnce(
      backendReviewsResponse({
        list: [reviewWithEmptyAvatar],
        total: 1,
        page: 1,
        size: 20,
        total_page: 1,
      }),
    );

    const result = await getHomeSnapshot({ schoolId: 4 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.feedItems[0]?.author.avatar).toBe(DEFAULT_AUTHOR_AVATAR);
  });

  describe('error normalization', () => {
    it('maps code !== 200 to { ok: false, error: { code: "unknown", message } }', async () => {
      fetchMock.mockResolvedValueOnce(
        backendResponse({
          code: 5000,
          message: '服务器繁忙',
          data: null,
        }),
      );

      const result = await getHomeSnapshot({ schoolId: 4 });

      expect(result).toEqual({
        ok: false,
        error: { code: 'unknown', message: '服务器繁忙' },
      });
    });

    it('maps code === 200 with data === null to network_error', async () => {
      fetchMock.mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: null,
        }),
      );

      const result = await getHomeSnapshot({ schoolId: 4 });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('network_error');
        expect(typeof result.error.message).toBe('string');
        expect(result.error.message.length).toBeGreaterThan(0);
      }
    });

    it('maps code === 200 with malformed data shape to network_error', async () => {
      fetchMock.mockResolvedValueOnce(
        backendResponse({
          code: 200,
          message: '成功',
          data: {
            list: 'bad',
            total: 0,
            page: 1,
            size: 20,
            total_page: 1,
          },
        }),
      );

      const result = await getHomeSnapshot({ schoolId: 4 });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('network_error');
      }
    });

    it('returns a normalized error when fetch rejects, never throws', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

      const result = await getHomeSnapshot({ schoolId: 4 });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('network_error');
      }
    });
  });
});
