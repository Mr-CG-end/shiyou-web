import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { getHomeRankingPanelState } from './home-ranking-state';
import { HomeRankingPair } from './HomeRankingPair';

const rankingData = vi.hoisted(() => ({
  reviews: [
    {
      id: 'review-1',
      rank: 1,
      title: '芝士奶盖好喝',
      authorName: '芝士奶盖好喝',
      authorAvatar: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
      description: '学校隐藏的宝藏小店',
      likeCount: 862,
    },
  ],
  stores: [
    {
      id: 'store-1',
      rank: 1,
      name: '热涛食堂二楼',
      thumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
      rating: 4.8,
      pricePerPerson: '22',
    },
    {
      id: 'store-2',
      rank: 2,
      name: '熊猫炸鸡',
      thumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
      rating: 4.7,
      pricePerPerson: '20',
    },
  ],
}));

vi.mock('./home-rankings', () => ({
  useHomeRankings: () => ({
    isReviewsLoading: false,
    isStoresLoading: false,
    rankedReviews: rankingData.reviews,
    rankedStores: rankingData.stores,
    reviewsError: null,
    storesError: null,
  }),
}));

describe('getHomeRankingPanelState', () => {
  it('returns loading while the home snapshot is loading', () => {
    expect(getHomeRankingPanelState({ errorMessage: null, isLoading: true, itemCount: 0 })).toBe(
      'loading',
    );
  });

  it('returns error only when there is an error and no cached ranking data', () => {
    expect(
      getHomeRankingPanelState({
        errorMessage: '加载失败',
        isLoading: false,
        itemCount: 0,
      }),
    ).toBe('error');
    expect(
      getHomeRankingPanelState({
        errorMessage: '加载失败',
        isLoading: false,
        itemCount: 3,
      }),
    ).toBe('ready');
  });

  it('returns empty when loading has finished without ranking items', () => {
    expect(getHomeRankingPanelState({ errorMessage: null, isLoading: false, itemCount: 0 })).toBe(
      'empty',
    );
  });

  it('returns ready when ranking items are available', () => {
    expect(getHomeRankingPanelState({ errorMessage: null, isLoading: false, itemCount: 3 })).toBe(
      'ready',
    );
  });
});

describe('HomeRankingPair', () => {
  it('renders review ranking before store ranking', () => {
    const html = renderToStaticMarkup(createElement(HomeRankingPair));

    expect(html.indexOf('评价热度榜')).toBeLessThan(html.indexOf('热门店铺榜'));
  });

  it('renders store ranking rows without visual rank badges', () => {
    const html = renderToStaticMarkup(createElement(HomeRankingPair));

    expect(html).toContain('熊猫炸鸡');
    expect(html).not.toContain('bg-sy-rank');
  });
});
