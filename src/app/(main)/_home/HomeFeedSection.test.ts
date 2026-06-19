import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReviewFeedItem } from '@/types/home';
import { HomeFeedSection } from './HomeFeedSection';

const homeData: {
  activeCategory: 'overall';
  errorMessage: string | null;
  feedItems: ReviewFeedItem[];
  hasMore: boolean;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  loadMore: ReturnType<typeof vi.fn>;
  retryFeed: ReturnType<typeof vi.fn>;
  setActiveCategory: ReturnType<typeof vi.fn>;
} = {
  activeCategory: 'overall',
  errorMessage: null,
  feedItems: [],
  hasMore: false,
  isInitialLoading: false,
  isLoadingMore: false,
  loadMore: vi.fn(),
  retryFeed: vi.fn(),
  setActiveCategory: vi.fn(),
};

const reviewItem: ReviewFeedItem & { dislikeCount: number } = {
  id: 'review-1',
  storeName: '校门口奶茶店',
  storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
  verified: true,
  rating: 4.8,
  pricePerPerson: '20',
  body: '这家奶茶店真的绝绝子！',
  images: [],
  author: {
    name: '匿名食友',
    avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
  },
  publishedAt: '12小时前',
  likeCount: 189,
  dislikeCount: 7,
  commentCount: 34,
  keyTags: ['超值划算', '分量十足'],
};

vi.mock('./HomeDataContext', () => ({
  useHomeData: () => homeData,
}));

vi.mock('./useReviewInteractionGuard', () => ({
  useReviewInteractionGuard: () => ({
    notifyLoginRequired: (action: () => void) => {
      action();
    },
    dialogElement: null,
    router: { push: vi.fn() },
  }),
}));

vi.mock('antd-mobile', () => ({
  ImageViewer: {
    Multi: {
      show: vi.fn(),
    },
    show: vi.fn(),
  },
}));

function renderSection(): string {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(HomeFeedSection),
    ),
  );
}

describe('HomeFeedSection', () => {
  it('renders the homepage empty-feed illustration when there are no reviews', () => {
    const html = renderSection();

    expect(html).toContain('feed-empty.webp');
    expect(html).toContain('首页评价空态插画');
    expect(html).toContain('还没有新的食友评价');
  });

  it('reuses the homepage empty-feed illustration when the feed fails to load', () => {
    homeData.errorMessage = '加载失败';

    const html = renderSection();

    expect(html).toContain('feed-empty.webp');
    expect(html).toContain('首页评价空态插画');
    expect(html).toContain('加载失败，点击刷新');

    homeData.errorMessage = null;
  });

  it('does not render dislike controls for homepage feed items', () => {
    homeData.feedItems = [reviewItem];

    const html = renderSection();

    expect(html).not.toContain('7 次踩');
    expect(html).toContain('34 条评论');

    homeData.feedItems = [];
  });
});
