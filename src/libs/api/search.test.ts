import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSearchResults } from './search';

const fetchMock = vi.fn<typeof fetch>();
const DEFAULT_AUTHOR_AVATAR = '/assets/defaults/default-avatar.webp';

const backendReview = {
  id: 5,
  user: {
    id: 10,
    nickname: '用户7f848e',
  },
  shop: {
    id: 3,
    name: '工学部清真食堂',
    address: '武汉大学工学部清真食堂',
    cover_image: 'https://your-bucket.com/shops/3/cover.jpg',
  },
  content: '工学部清真食堂的拉面真的太好吃了！',
  overall_score: 4.6,
  avg_price: 15,
  cover_image: 'https://your-bucket.com/reviews/5/image_001.jpg',
  images: [
    {
      id: 1,
      display_url: 'https://your-bucket.com/reviews/5/image_001.jpg',
      sort_order: 1,
    },
  ],
  tags: [
    { id: 4, name: '咸鲜适中' },
    { id: 5, name: '酸爽开胃' },
  ],
  verified_status: 2,
  like_count: 135,
  comment_count: 28,
  created_at: '13小时前',
};

const backendShop = {
  id: 1,
  name: '学苑食堂一楼',
  address: '武汉大学信息学部学苑食堂',
  avg_score: 4.25,
  effective_review_count: 128,
  avg_price: 15,
};

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('search API adapter', () => {
  it('gets the review tab and maps it to home feed items', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          review_tab: {
            list: [backendReview],
            total: 2,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review' });

    const requestUrl = requestUrlAt();
    expect(requestUrl.pathname).toBe('/api/v1/search');
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      keyword: '食堂',
      tab: 'review',
      page: '1',
      size: '20',
      schoolId: '4',
    });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'review') {
      throw new Error('expected a review tab result');
    }
    expect(result.data.reviews).toHaveLength(1);
    expect(result.data.reviews[0]).toMatchObject({
      id: '5',
      storeName: '工学部清真食堂',
      rating: 4.6,
      pricePerPerson: '15',
      author: { name: '用户7f848e' },
      images: [{ src: 'https://your-bucket.com/reviews/5/image_001.jpg' }],
      publishedAt: '13小时前',
      storeThumb: 'https://your-bucket.com/shops/3/cover.jpg',
      keyTags: ['咸鲜适中', '酸爽开胃'],
    });
    expect(result.data.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 2,
      hasMore: false,
    });
  });

  it('maps the review tab author avatar from the backend user avatar field', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          review_tab: {
            list: [
              {
                ...backendReview,
                user: {
                  id: 10,
                  nickname: '用户7f848e',
                  avatar: 'https://192.168.10.7:9000/users-avatar/avatars/10/a.png',
                },
              },
            ],
            total: 1,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review' });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'review') {
      throw new Error('expected a review tab result');
    }
    expect(result.data.reviews[0]?.author.avatar).toBe(
      'https://192.168.10.7:9000/users-avatar/avatars/10/a.png',
    );
  });

  it('falls back to the default author avatar when the review tab avatar is empty', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          review_tab: {
            list: [
              {
                ...backendReview,
                user: {
                  id: 10,
                  nickname: '用户7f848e',
                  avatar: '',
                },
              },
            ],
            total: 1,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review' });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'review') {
      throw new Error('expected a review tab result');
    }
    expect(result.data.reviews[0]?.author.avatar).toBe(DEFAULT_AUTHOR_AVATAR);
  });

  it('passes custom pagination params when loading the next result page', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          review_tab: {
            list: [],
            total: 42,
            page: 2,
            size: 20,
            total_page: 3,
          },
        },
      }),
    );

    const result = await getSearchResults({
      keyword: '食堂',
      schoolId: 4,
      tab: 'review',
      page: 2,
      pageSize: 20,
    });

    const requestUrl = requestUrlAt();
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      keyword: '食堂',
      tab: 'review',
      page: '2',
      size: '20',
      schoolId: '4',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('expected a paginated review tab result');
    }
    expect(result.data.pagination).toEqual({
      page: 2,
      pageSize: 20,
      total: 42,
      hasMore: true,
    });
  });

  it('passes review sort when requesting sorted review results', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          review_tab: {
            list: [],
            total: 0,
            page: 1,
            size: 20,
            total_page: 0,
          },
        },
      }),
    );

    await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review', sort: 'latest' });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      keyword: '食堂',
      tab: 'review',
      page: '1',
      size: '20',
      schoolId: '4',
      sort: 'latest',
    });
  });

  it('passes sort for shop search requests', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          shop_tab: {
            list: [],
            total: 0,
            page: 1,
            size: 20,
            total_page: 0,
          },
        },
      }),
    );

    await getSearchResults({
      keyword: '食堂',
      schoolId: 4,
      shopScope: 1,
      sort: 'hot',
      tab: 'shop',
    });

    expect(requestUrlAt().searchParams.get('sort')).toBe('hot');
    expect(requestUrlAt().searchParams.get('schoolId')).toBe('4');
    expect(requestUrlAt().searchParams.get('shopScope')).toBe('1');
    expect(requestUrlAt().searchParams.has('shop_scope')).toBe(false);
  });

  it('gets the shop tab and maps it to shop results', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          shop_tab: {
            list: [backendShop],
            total: 5,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'shop' });

    expect(requestUrlAt().searchParams.get('tab')).toBe('shop');
    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'shop') {
      throw new Error('expected a shop tab result');
    }
    expect(result.data.shops).toEqual([
      {
        id: '1',
        name: '学苑食堂一楼',
        thumb: '',
        location: '武汉大学信息学部学苑食堂',
        rating: 4.25,
        reviewCount: 128,
        pricePerPerson: '15',
      },
    ]);
  });

  it('allows empty keyword shop requests for school-based nearby shops', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '',
          shop_tab: {
            list: [],
            total: 0,
            page: 1,
            size: 5,
            total_page: 0,
          },
        },
      }),
    );

    const result = await getSearchResults({
      keyword: '',
      schoolId: 4,
      shopScope: 2,
      tab: 'shop',
      pageSize: 5,
    });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      keyword: '',
      tab: 'shop',
      page: '1',
      size: '5',
      schoolId: '4',
      shopScope: '2',
    });
    expect(result.ok).toBe(true);
  });

  it('maps a null shop avg_price to an empty price string', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '北京',
          shop_tab: {
            list: [{ ...backendShop, avg_price: null }],
            total: 1,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '北京', schoolId: 4, tab: 'shop' });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'shop') {
      throw new Error('expected a shop tab result');
    }
    expect(result.data.shops[0]?.pricePerPerson).toBe('');
  });

  it('maps a null shop avg_score to zero instead of rejecting the shop tab', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '食堂',
          shop_tab: {
            list: [{ ...backendShop, avg_score: null, effective_review_count: 0 }],
            total: 1,
            page: 1,
            size: 20,
            total_page: 1,
          },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'shop' });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'shop') {
      throw new Error('expected a shop tab result');
    }
    expect(result.data.shops[0]).toMatchObject({
      id: '1',
      rating: 0,
      reviewCount: 0,
    });
  });

  it('returns an empty list when the backend returns no matches', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          keyword: '没有结果',
          review_tab: { list: [], total: 0, page: 1, size: 20, total_page: 0 },
        },
      }),
    );

    const result = await getSearchResults({ keyword: '没有结果', schoolId: 4, tab: 'review' });

    expect(result.ok).toBe(true);
    if (!result.ok || result.data.tab !== 'review') {
      throw new Error('expected a review tab result');
    }
    expect(result.data.reviews).toEqual([]);
  });

  describe('error normalization', () => {
    it('maps code !== 200 to { ok: false, error: { code: "unknown", message } }', async () => {
      fetchMock.mockResolvedValueOnce(
        backendResponse({ code: 5000, message: '服务器繁忙', data: null }),
      );

      const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review' });

      expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '服务器繁忙' } });
    });

    it('maps a missing tab payload to network_error', async () => {
      fetchMock.mockResolvedValueOnce(
        backendResponse({ code: 200, message: '成功', data: { keyword: '食堂' } }),
      );

      const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'shop' });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('network_error');
      }
    });

    it('returns a normalized error when fetch rejects, never throws', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

      const result = await getSearchResults({ keyword: '食堂', schoolId: 4, tab: 'review' });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('network_error');
      }
    });
  });
});
