import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReviewFeedItem } from '@/types/home';
import { HomeReviewCard } from './HomeReviewCard';

vi.mock('antd-mobile', () => ({
  Toast: {
    show: vi.fn(),
  },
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

const reviewItem: ReviewFeedItem = {
  id: 'review-1',
  storeName: '紫荆园川菜馆',
  storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
  verified: true,
  rating: 4.7,
  pricePerPerson: '65',
  body: '川菜很正宗，麻辣适中，价格也划算！推荐水煮鱼。',
  images: [{ src: 'http://img/review-display.webp' }],
  author: {
    name: '虞欣怡',
    avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
    tag: '大三',
  },
  publishedAt: '05-27 08:18',
  likeCount: 890,
  commentCount: 120,
  keyTags: ['包装精美', '分量足'],
};

function renderCard(item: ReviewFeedItem): string {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(HomeReviewCard, { item }),
    ),
  );
}

describe('HomeReviewCard', () => {
  it('does not render save controls when the home feed has no save feature', () => {
    const html = renderCard(reviewItem);

    expect(html).not.toContain('收藏');
  });

  it('keeps metadata compact', () => {
    const html = renderCard(reviewItem);

    expect(html).toContain('已验证');
    expect(html).toContain('¥65/人');
  });

  it('does not render student grade tags next to the author', () => {
    const html = renderCard(reviewItem);

    expect(html).not.toContain('大三');
  });

  it('links feed images to the detail page without rendering an image viewer button', () => {
    const html = renderCard(reviewItem);

    expect(html).toContain('href="/review/review-1"');
    expect(html).not.toContain('<button aria-label="紫荆园川菜馆 评价配图 1"');
  });

  it('uses the backend interaction state as the initial like state', () => {
    const html = renderCard({ ...reviewItem, interactionState: 'liked' });

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('fill-sy-primary');
  });
});
