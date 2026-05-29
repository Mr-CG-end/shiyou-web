import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HomeFeedSection } from './HomeFeedSection';

const homeData = {
  activeCategory: 'overall',
  errorMessage: null as string | null,
  feedItems: [],
  hasMore: false,
  isInitialLoading: false,
  isLoadingMore: false,
  loadMore: vi.fn(),
  retryFeed: vi.fn(),
  setActiveCategory: vi.fn(),
};

vi.mock('./HomeDataContext', () => ({
  useHomeData: () => homeData,
}));

vi.mock('./useReviewInteractionGuard', () => ({
  useReviewInteractionGuard: () => ({
    notifyLoginRequired: vi.fn(),
  }),
}));

describe('HomeFeedSection', () => {
  it('renders the homepage empty-feed illustration when there are no reviews', () => {
    const html = renderToStaticMarkup(createElement(HomeFeedSection));

    expect(html).toContain('feed-empty.webp');
    expect(html).toContain('首页评价空态插画');
    expect(html).toContain('还没有新的食友评价');
  });

  it('reuses the homepage empty-feed illustration when the feed fails to load', () => {
    homeData.errorMessage = '加载失败';

    const html = renderToStaticMarkup(createElement(HomeFeedSection));

    expect(html).toContain('feed-empty.webp');
    expect(html).toContain('首页评价空态插画');
    expect(html).toContain('加载失败，点击刷新');

    homeData.errorMessage = null;
  });
});
