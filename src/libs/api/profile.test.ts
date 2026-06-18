import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMyReview,
  getMyLikes,
  getMyReviews,
  getProfile,
  updateProfile,
  uploadAvatar,
} from './profile';

const fetchMock = vi.fn<typeof fetch>();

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

function requestMethodAt(callIndex = 0): string | undefined {
  return fetchMock.mock.calls[callIndex]?.[1]?.method;
}

const backendProfile = {
  id: 12,
  created_at: '2026-05-25T21:57:45.67+08:00',
  nickname: '惠琳',
  avatar: 'https://192.168.10.7:9000/users-avatar/avatars/12/a.png',
  bio: '美食治愈一切',
  city: '新乡',
  like_count: 36,
  receive_like_count: 128,
  review_count: 12,
};

const backendReview = {
  id: 6,
  user: { id: 3, nickname: '用户小明', avatar: 'https://img/u.png' },
  shop: {
    id: 4,
    name: '星湖园食堂',
    address: '武汉大学星湖园食堂',
    cover_image: 'http://img/shop.webp',
  },
  content: '评价内容',
  overall_score: 1.5,
  avg_price: 22,
  images: [{ id: 8, display_url: 'http://img/r.webp', sort_order: 1 }],
  cover_image: 'http://img/r.webp',
  tags: [{ id: 7, name: '超值划算' }],
  verified_status: 2,
  like_count: 13,
  comment_count: 18,
  created_at: '2天前',
  user_reaction: null,
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('profile adapter', () => {
  it('gets and maps the profile', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: backendProfile }),
    );

    const result = await getProfile();

    expect(requestUrlAt().pathname).toBe('/api/v1/users/profile');
    expect(requestMethodAt()).toBe('GET');
    expect(result).toEqual({
      ok: true,
      data: {
        id: '12',
        nickname: '惠琳',
        avatar: 'https://192.168.10.7:9000/users-avatar/avatars/12/a.png',
        bio: '美食治愈一切',
        city: '新乡',
        joinDate: '2026 年 5 月加入',
        reviewsCount: 12,
        likesReceived: 128,
        likesGiven: 36,
      },
    });
  });

  it('PUTs only provided profile fields', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await updateProfile({ nickname: '新昵称' });

    expect(requestUrlAt().pathname).toBe('/api/v1/users/profile');
    expect(requestMethodAt()).toBe('PUT');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ nickname: '新昵称' }));
    expect(result).toEqual({ ok: true, data: true });
  });

  it('uploads avatar and returns the url', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { url: 'https://img/new.webp' } }),
    );

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const result = await uploadAvatar(file);

    expect(requestUrlAt().pathname).toBe('/api/v1/users/avatar');
    expect(requestMethodAt()).toBe('POST');
    expect(result).toEqual({ ok: true, data: 'https://img/new.webp' });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 10_002, message: '登录身份无效', data: null }),
    );

    const result = await getProfile();

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '登录身份无效' } });
  });

  it('maps malformed profile data to network_error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { nickname: 1 } }),
    );

    const result = await getProfile();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });

  it('gets and maps my_reviews with pagination', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { list: [backendReview], total: 1, page: 1, size: 20, total_page: 1 },
      }),
    );

    const result = await getMyReviews(1, 20);

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/users/my_reviews');
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: '1', size: '20' });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]).toMatchObject({
      id: '6',
      images: [{ src: 'http://img/r.webp' }],
      storeName: '星湖园食堂',
      storeThumb: 'http://img/shop.webp',
    });
    expect(result.data.pagination).toEqual({ page: 1, pageSize: 20, total: 1, hasMore: false });
  });

  it('gets my_likes from its own endpoint', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { list: [backendReview], total: 1, page: 2, size: 20, total_page: 2 },
      }),
    );

    const result = await getMyLikes(2, 20);

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/users/my_likes');
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2', size: '20' });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.items[0]?.interactionState).toBe('liked');
  });

  it('deletes a review by id', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await deleteMyReview('6');

    expect(requestUrlAt().pathname).toBe('/api/v1/reviews/6');
    expect(requestMethodAt()).toBe('DELETE');
    expect(result).toEqual({ ok: true, data: true });
  });

  it('returns a normalized error when fetch rejects, never throws', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await getProfile();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});
