import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMyReview,
  getMyLikedReviews,
  getMyReviews,
  getProfileOverview,
  unlikeReview,
  updateProfile,
} from './profile';

const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();

function jsonResponse(payload: unknown): Response {
  return Response.json(payload);
}

const profileUser = {
  nickname: '惠琳',
  bio: '签名',
  city: '新乡',
  joinDate: '2026 年 3 月加入',
  avatar: '/avatar.webp',
  reviewsCount: 12,
  likesReceived: 128,
  likesGiven: 36,
};

const reviewItem = {
  id: 'review-retao',
  storeName: '热涛食堂二楼',
  storeType: '风味档口',
  storeThumb: '/store.webp',
  distanceMeters: 320,
  verified: true,
  rating: 4.8,
  pricePerPerson: '22',
  body: '评价内容',
  images: [],
  author: {
    name: '惠琳',
    avatar: '/avatar.webp',
  },
  publishedAt: '2 小时前',
  likeCount: 42,
  commentCount: 6,
  keyTags: ['味道好'],
  categoryKey: 'canteen',
};

const likedReviewItem = {
  id: 'liked-1',
  reviewId: 'review-retao',
  storeName: '热涛食堂二楼',
  authorName: '快乐干饭人',
  summary: '评价摘要',
  rating: 4.8,
  likedAt: '今天 14:02',
  likeCount: 862,
  dislikeCount: 4,
  commentCount: 38,
  viewCount: 5240,
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('profile API helpers', () => {
  it('loads profile data from Next mock routes', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          user: profileUser,
          avatarOptions: ['/avatar.webp'],
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ reviews: [reviewItem] }))
      .mockResolvedValueOnce(jsonResponse({ likes: [likedReviewItem] }));

    await expect(getProfileOverview()).resolves.toMatchObject({
      user: { nickname: '惠琳' },
      avatarOptions: ['/avatar.webp'],
    });
    await expect(getMyReviews()).resolves.toMatchObject([{ id: 'review-retao' }]);
    await expect(getMyLikedReviews()).resolves.toMatchObject([{ id: 'liked-1' }]);

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/profile');
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/profile/reviews');
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/profile/likes');
  });

  it('submits profile mutations to Next mock routes', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          user: { ...profileUser, nickname: '食友新昵称' },
          avatarOptions: ['/avatar.webp'],
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ deletedId: 'review-retao' }))
      .mockResolvedValueOnce(jsonResponse({ deletedId: 'liked-1' }));

    await expect(updateProfile({ nickname: '食友新昵称' })).resolves.toMatchObject({
      user: { nickname: '食友新昵称' },
    });
    await expect(deleteMyReview('review-retao')).resolves.toEqual({ deletedId: 'review-retao' });
    await expect(unlikeReview('liked-1')).resolves.toEqual({ deletedId: 'liked-1' });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: '食友新昵称' }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/profile/reviews/review-retao', {
      method: 'DELETE',
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/profile/likes/liked-1', {
      method: 'DELETE',
    });
  });
});
