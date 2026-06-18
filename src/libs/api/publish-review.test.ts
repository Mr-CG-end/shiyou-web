import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createPendingShop,
  getApplicableTags,
  getDishCategories,
  getNearbyShops,
  getPublishStoreDetail,
  getSchools,
  submitReview,
  uploadReviewImage,
  uploadVoucher,
} from './publish-review';

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function sampleImage(): File {
  return new File([new Uint8Array([1, 2, 3])], 'food.png', { type: 'image/png' });
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function requestBodyAt(callIndex = 0): Record<string, unknown> {
  const body = fetchMock.mock.calls[callIndex]?.[1]?.body;
  if (typeof body !== 'string') {
    throw new TypeError('expected fetch body to be a JSON string');
  }
  const parsed: unknown = JSON.parse(body);
  if (!isRecord(parsed)) {
    throw new TypeError('expected fetch body to be a JSON object');
  }
  return parsed;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('publish-review upload adapter', () => {
  it('posts multipart form data and returns the first image asset', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          image_assets: [
            {
              original_url: 'http://192.168.10.7:9000/review-images/original/a.png',
              display_url: 'http://192.168.10.7:9000/review-images/display/a.jpg',
            },
          ],
        },
      }),
    );

    const result = await uploadReviewImage(sampleImage());

    const [requestUrl, init] = fetchMock.mock.calls[0] ?? [];
    if (typeof requestUrl !== 'string') {
      throw new TypeError('expected fetch to be called with a URL string');
    }
    expect(new URL(requestUrl, 'http://localhost').pathname).toBe(
      '/api/v1/reviews/upload/review-images',
    );
    expect(init?.method).toBe('POST');
    const body = init?.body;
    expect(body).toBeInstanceOf(FormData);
    if (body instanceof FormData) {
      expect(body.get('images')).toBeInstanceOf(File);
    }

    expect(result).toEqual({
      ok: true,
      data: {
        original_url: 'http://192.168.10.7:9000/review-images/original/a.png',
        display_url: 'http://192.168.10.7:9000/review-images/display/a.jpg',
      },
    });
  });

  it('accepts backend image upload responses with urls[]', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          urls: ['http://192.168.10.7:9000/review-images/a.webp'],
        },
      }),
    );

    const result = await uploadReviewImage(sampleImage());

    expect(result).toEqual({
      ok: true,
      data: {
        original_url: 'http://192.168.10.7:9000/review-images/a.webp',
        display_url: 'http://192.168.10.7:9000/review-images/a.webp',
      },
    });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 5000, message: '上传失败', data: null }),
    );

    const result = await uploadReviewImage(sampleImage());

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '上传失败' } });
  });

  it('treats an empty image_assets payload as a format error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { image_assets: [] } }),
    );

    const result = await uploadReviewImage(sampleImage());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('unknown');
    }
  });

  it('returns a normalized error when fetch rejects, never throws', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await uploadReviewImage(sampleImage());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});

describe('uploadVoucher', () => {
  it('posts multipart form data with field "voucher" and returns the voucher asset', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          voucher_asset: {
            original_url: 'http://192.168.10.7:9000/voucher/original/a.png',
            display_url: 'http://192.168.10.7:9000/voucher/display/a.jpg',
          },
        },
      }),
    );

    const result = await uploadVoucher(sampleImage());

    expect(requestUrlAt().pathname).toBe('/api/v1/reviews/upload/voucher');
    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(body).toBeInstanceOf(FormData);
    if (body instanceof FormData) {
      expect(body.get('voucher')).toBeInstanceOf(File);
    }
    expect(result).toEqual({
      ok: true,
      data: {
        original_url: 'http://192.168.10.7:9000/voucher/original/a.png',
        display_url: 'http://192.168.10.7:9000/voucher/display/a.jpg',
      },
    });
  });

  it('accepts backend voucher upload responses with url', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          url: 'http://192.168.10.7:9000/voucher/a.webp',
        },
      }),
    );

    const result = await uploadVoucher(sampleImage());

    expect(result).toEqual({
      ok: true,
      data: {
        original_url: 'http://192.168.10.7:9000/voucher/a.webp',
        display_url: 'http://192.168.10.7:9000/voucher/a.webp',
      },
    });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 5000, message: '上传失败', data: null }),
    );

    const result = await uploadVoucher(sampleImage());

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '上传失败' } });
  });

  it('treats a missing voucher_asset as a format error', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: {} }));

    const result = await uploadVoucher(sampleImage());

    expect(result.ok).toBe(false);
  });
});

describe('submitReview', () => {
  it('maps camelCase payload to the publish-review OpenAPI body and returns the reviewID', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { reviewID: 42 } }),
    );

    const result = await submitReview({
      shopId: 7,
      content: '味道很好分量足环境干净服务热情',
      tasteScore: 5,
      priceScore: 4,
      environmentScore: 4,
      serviceScore: 5,
      avgPrice: 25,
      imageAssets: [
        {
          original_url: 'http://img/original-a.png',
          display_url: 'http://img/display-a.jpg',
        },
      ],
      tagIds: [1, 2],
      dishCategoryIds: [3],
      voucherAsset: {
        original_url: 'http://voucher/original-b.png',
        display_url: 'http://voucher/display-b.jpg',
      },
    });

    expect(requestUrlAt().pathname).toBe('/api/v1/reviews');
    expect(requestBodyAt()).toEqual({
      shop_id: 7,
      content: '味道很好分量足环境干净服务热情',
      taste_score: 5,
      price_score: 4,
      environment_score: 4,
      service_score: 5,
      avg_price: 25,
      image_assets: [
        {
          original_url: 'http://img/original-a.png',
          display_url: 'http://img/display-a.jpg',
        },
      ],
      tag_ids: [1, 2],
      dish_category_ids: [3],
      voucher_asset: {
        original_url: 'http://voucher/original-b.png',
        display_url: 'http://voucher/display-b.jpg',
      },
    });
    expect(result).toEqual({ ok: true, data: '42' });
  });

  it('omits optional fields when not provided', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { reviewID: 1 } }),
    );

    await submitReview({
      shopId: 7,
      content: '内容内容内容内容内容',
      tasteScore: 4.5,
      priceScore: 4.5,
      environmentScore: 4.5,
      serviceScore: 4.5,
      imageAssets: [],
      tagIds: [],
      dishCategoryIds: [],
    });

    const body = requestBodyAt();
    expect(body).not.toHaveProperty('avg_price');
    expect(body).not.toHaveProperty('voucher_asset');
    expect(body).not.toHaveProperty('images');
    expect(body).not.toHaveProperty('voucher_url');
  });

  it('passes the business message through on code !== 200 (for duplicate/limit dialogs)', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 3007, message: '7天内不能对该店铺重复发布评价', data: null }),
    );

    const result = await submitReview({
      shopId: 7,
      content: '内容内容内容内容内容',
      tasteScore: 4.5,
      priceScore: 4.5,
      environmentScore: 4.5,
      serviceScore: 4.5,
      imageAssets: [],
      tagIds: [],
      dishCategoryIds: [],
    });

    expect(result).toEqual({
      ok: false,
      error: { code: 'unknown', message: '7天内不能对该店铺重复发布评价' },
    });
  });

  it('returns a normalized error when fetch rejects, never throws', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await submitReview({
      shopId: 7,
      content: '内容内容内容内容内容',
      tasteScore: 4.5,
      priceScore: 4.5,
      environmentScore: 4.5,
      serviceScore: 4.5,
      imageAssets: [],
      tagIds: [],
      dishCategoryIds: [],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});

describe('createPendingShop', () => {
  it('submits schoolId (not schoolName) + categories[] and returns the shopId (campus)', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { shopId: 88 } }),
    );

    const result = await createPendingShop({
      name: '热涛食堂二楼',
      shopScope: 1,
      internalShopType: 1,
      schoolId: 3,
      categories: ['食堂快餐'],
      address: '河南师范大学东区食堂二楼',
      locationNote: '二楼右侧',
      longitude: 113.9,
      latitude: 35.3,
    });

    expect(requestUrlAt().pathname).toBe('/api/v1/web/shop/pending');
    expect(requestBodyAt()).toEqual({
      name: '热涛食堂二楼',
      shopScope: 1,
      internalShopType: 1,
      schoolId: 3,
      categories: ['食堂快餐'],
      address: '河南师范大学东区食堂二楼',
      locationNote: '二楼右侧',
      longitude: 113.9,
      latitude: 35.3,
    });
    expect(requestBodyAt()).not.toHaveProperty('schoolName');
    expect(result).toEqual({ ok: true, data: 88 });
  });

  it('submits internalShopType for off-campus shops', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { shopId: 9 } }),
    );

    await createPendingShop({
      name: '校外炸鸡',
      shopScope: 2,
      internalShopType: 4,
      categories: ['炸鸡·汉堡'],
      address: '建设路',
      locationNote: '建设路东侧',
      longitude: 113.9,
      latitude: 35.3,
    });

    const body = requestBodyAt();
    expect(body).toHaveProperty('internalShopType', 4);
    expect(body).not.toHaveProperty('schoolName');
  });

  it('trims locationNote before creating a pending shop', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { shopId: 10 } }),
    );

    await createPendingShop({
      name: '校外炸鸡',
      shopScope: 2,
      internalShopType: 4,
      categories: ['炸鸡·汉堡'],
      address: '建设路',
      locationNote: ' 建设路东侧 ',
      longitude: 113.9,
      latitude: 35.3,
    });

    expect(requestBodyAt()).toHaveProperty('locationNote', '建设路东侧');
  });

  it('passes the business message through on code !== 200 (for the daily limit dialog)', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 4002, message: '今日新增店铺数量已达上限', data: null }),
    );

    const result = await createPendingShop({
      name: '校外炸鸡',
      shopScope: 2,
      internalShopType: 4,
      categories: ['炸鸡·汉堡'],
      address: '建设路',
      locationNote: '建设路东侧',
      longitude: 113.9,
      latitude: 35.3,
    });

    expect(result).toEqual({
      ok: false,
      error: { code: 'unknown', message: '今日新增店铺数量已达上限' },
    });
  });
});

describe('getSchools / getDishCategories', () => {
  it('maps schools to {id, name}[]', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: [
          { id: 1, name: '河南师范大学' },
          { id: 2, name: '新乡医学院' },
        ],
      }),
    );

    const result = await getSchools();

    expect(requestUrlAt().pathname).toBe('/api/v1/web/schools');
    expect(result).toEqual({
      ok: true,
      data: [
        { id: 1, name: '河南师范大学' },
        { id: 2, name: '新乡医学院' },
      ],
    });
  });

  it('returns an empty list when dish categories payload is not an array', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await getDishCategories();

    expect(requestUrlAt().pathname).toBe('/api/v1/web/dish-categories');
    expect(result).toEqual({ ok: true, data: [] });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 5000, message: '服务繁忙', data: null }),
    );

    const result = await getSchools();

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '服务繁忙' } });
  });
});

describe('getApplicableTags', () => {
  it('requires shopType in the query and parses the flat data.tags[] shape', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          tags: [
            { id: 4, name: '咸鲜适中', categoryId: 1 },
            { id: 5, name: '酸爽开胃', categoryId: 1 },
          ],
          total: 2,
          hasMore: false,
        },
      }),
    );

    const result = await getApplicableTags({ shopType: 4, limit: 10, excludeIds: [1, 2] });

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/web/tags/applicable');
    expect(url.searchParams.get('shopType')).toBe('4');
    expect(url.searchParams.get('limit')).toBe('10');
    expect(url.searchParams.get('excludeIds')).toBe('1,2');
    expect(result).toEqual({
      ok: true,
      data: [
        { id: 4, name: '咸鲜适中' },
        { id: 5, name: '酸爽开胃' },
      ],
    });
  });

  it('flattens the grouped object shape into {id, name}[]', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          taste: [{ id: 1, name: '口味好' }],
          price_ratio: [{ id: 2, name: '划算' }],
          weakness: [],
        },
      }),
    );

    const result = await getApplicableTags({ shopType: 1 });

    expect(result).toEqual({
      ok: true,
      data: [
        { id: 1, name: '口味好' },
        { id: 2, name: '划算' },
      ],
    });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 5000, message: '服务繁忙', data: null }),
    );

    const result = await getApplicableTags({ shopType: 2 });

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '服务繁忙' } });
  });
});

describe('getNearbyShops', () => {
  it('calls the nearby shops endpoint and maps the OpenAPI response to search shop cards', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 9425,
              name: '喜来乐馄饨包子',
              address: '发展·红星城市广场1-104商铺',
              locationNote: '红星城市广场东门',
              cover_image: 'http://img/shop-cover.jpg',
              categories: ['小吃快餐'],
              internalShopType: 3,
              avgScore: null,
              effectiveReviewCount: 0,
              distance: 1435,
            },
          ],
          total: 1,
          page: 1,
          size: 5,
          total_page: 1,
        },
      }),
    );

    const result = await getNearbyShops({
      latitude: 35.303_241,
      longitude: 113.926_682,
      schoolId: 4,
      keyword: '',
      page: 1,
      pageSize: 5,
    });

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/web/shops/nearby');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lat: '35.303241',
      lng: '113.926682',
      schoolId: '4',
      keyword: '',
      page: '1',
      size: '5',
    });
    expect(result).toEqual({
      ok: true,
      data: {
        shops: [
          {
            id: '9425',
            name: '喜来乐馄饨包子',
            thumb: 'http://img/shop-cover.jpg',
            location: '红星城市广场东门',
            rating: 0,
            reviewCount: 0,
            pricePerPerson: '',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 5,
          total: 1,
          hasMore: false,
        },
      },
    });
  });

  it('falls back to address when locationNote is empty and keeps numeric avgScore', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 1,
              name: '学苑食堂',
              address: '河南师范大学东区',
              locationNote: '',
              cover_image: '',
              categories: [],
              internalShopType: 1,
              avgScore: 4.6,
              effectiveReviewCount: 12,
              distance: 80,
            },
          ],
          total: 1,
          page: 1,
          size: 20,
          total_page: 1,
        },
      }),
    );

    const result = await getNearbyShops({
      latitude: 35.3,
      longitude: 113.9,
      schoolId: 4,
    });

    expect(requestUrlAt().searchParams.has('keyword')).toBe(false);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('expected nearby shops result');
    }
    expect(result.data.shops[0]).toMatchObject({
      location: '河南师范大学东区',
      rating: 4.6,
      reviewCount: 12,
    });
  });

  it('returns a format error when the nearby payload shape is malformed', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { list: [{ id: 1 }] } }),
    );

    const result = await getNearbyShops({
      latitude: 35.3,
      longitude: 113.9,
      schoolId: 4,
    });

    expect(result.ok).toBe(false);
  });
});

describe('getPublishStoreDetail', () => {
  it('derives scope label, joined category, note and tags shopType for a campus canteen', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          shopScope: 1,
          internalShopType: 1,
          categories: ['食堂快餐', '面食·粉类'],
          locationNote: '二楼右侧',
        },
      }),
    );

    const result = await getPublishStoreDetail('7');

    expect(requestUrlAt().pathname).toBe('/api/v1/shop/detail/7');
    expect(result).toEqual({
      ok: true,
      data: {
        scopeLabel: '校内 · 食堂',
        category: '食堂快餐 · 面食·粉类',
        locationNote: '二楼右侧',
        tagsShopType: 1,
      },
    });
  });

  it('maps an off-campus shop with null internalShopType to tags shopType 4', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          shopScope: 2,
          internalShopType: null,
          categories: null,
          locationNote: null,
        },
      }),
    );

    const result = await getPublishStoreDetail('9');

    expect(result).toEqual({
      ok: true,
      data: { scopeLabel: '校外', category: '', locationNote: '', tagsShopType: 4 },
    });
  });

  it('returns a format error when the detail shape is malformed', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { foo: 'bar' } }),
    );

    const result = await getPublishStoreDetail('9');

    expect(result.ok).toBe(false);
  });
});
