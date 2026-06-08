import { describe, expect, it } from 'vitest';
import type { ReviewRankingItem, ShopRankingItem } from '@/types/ranking';
import { mapReviewRankingToRankedReview, mapShopRankingToRankedStore } from './home-rankings';

describe('mapShopRankingToRankedStore', () => {
  it('extracts price digits, falls back to the default store cover, and uses finalScore as rating', () => {
    const item: ShopRankingItem = {
      id: '6',
      rank: 1,
      name: '校门口奶茶店',
      finalScore: 4.8,
      coverUrl: '',
      isVerified: true,
      perCapitaText: '20/人',
      shopTagText: '奶茶·果茶',
    };

    expect(mapShopRankingToRankedStore(item)).toEqual({
      id: '6',
      rank: 1,
      name: '校门口奶茶店',
      thumb: '/assets/defaults/default-store-cover.webp',
      rating: 4.8,
      pricePerPerson: '20',
    });
  });

  it('prefers ratingScore over finalScore and keeps a non-empty cover', () => {
    const item: ShopRankingItem = {
      id: '1',
      rank: 3,
      name: '学苑食堂一楼',
      finalScore: 9.9,
      coverUrl: 'http://img/c.webp',
      isVerified: true,
      ratingScore: 4.5,
      perCapitaText: '12/人',
    };

    expect(mapShopRankingToRankedStore(item)).toMatchObject({
      thumb: 'http://img/c.webp',
      rating: 4.5,
      pricePerPerson: '12',
    });
  });

  it('degrades a missing perCapitaText to an empty price string', () => {
    const item: ShopRankingItem = {
      id: '2',
      rank: 2,
      name: 'x',
      finalScore: 4,
      coverUrl: 'u',
      isVerified: false,
    };

    expect(mapShopRankingToRankedStore(item).pricePerPerson).toBe('');
  });
});

describe('mapReviewRankingToRankedReview', () => {
  it('uses store name as title, content excerpt as description, and the review cover image', () => {
    const item: ReviewRankingItem = {
      id: '5',
      rank: 1,
      storeName: '工学部清真食堂',
      coverUrl: 'http://img/r.webp',
      finalScore: 115,
      timeAgo: '05-30 16:00',
      isVerified: true,
      summary: '拉面真的太好吃了',
      likes: 145,
      comments: 28,
      views: 689,
      authorName: '用户8f9f42',
    };

    expect(mapReviewRankingToRankedReview(item)).toEqual({
      id: '5',
      rank: 1,
      title: '工学部清真食堂',
      authorName: '用户8f9f42',
      coverImage: 'http://img/r.webp',
      description: '拉面真的太好吃了',
      likeCount: 145,
    });
  });

  it('falls back to the anonymous author name when authorName is missing', () => {
    const item: ReviewRankingItem = {
      id: '9',
      rank: 2,
      storeName: 's',
      coverUrl: '',
      finalScore: 1,
      timeAgo: 't',
      isVerified: false,
      summary: 'x',
      likes: 0,
      comments: 0,
      views: 0,
    };

    expect(mapReviewRankingToRankedReview(item).authorName).toBe('匿名食友');
  });

  it('falls back to the default review cover when the ranking cover is missing', () => {
    const item: ReviewRankingItem = {
      id: '9',
      rank: 2,
      storeName: 's',
      coverUrl: '',
      finalScore: 1,
      timeAgo: 't',
      isVerified: false,
      summary: 'x',
      likes: 0,
      comments: 0,
      views: 0,
    };

    expect(mapReviewRankingToRankedReview(item).coverImage).toBe(
      '/assets/defaults/default-review-cover.webp',
    );
  });
});
