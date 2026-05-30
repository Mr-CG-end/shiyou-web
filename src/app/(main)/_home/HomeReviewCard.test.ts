import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReviewFeedItem } from '@/types/home';
import { HomeReviewCard } from './HomeReviewCard';

vi.mock('./useReviewInteractionGuard', () => ({
  useReviewInteractionGuard: () => ({
    notifyLoginRequired: vi.fn(),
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

const reviewItem: ReviewFeedItem = {
  id: 'review-1',
  storeName: '紫荆园川菜馆',
  storeType: '川菜',
  storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
  distanceMeters: 0,
  verified: true,
  rating: 4.7,
  pricePerPerson: '65',
  body: '川菜很正宗，麻辣适中，价格也划算！推荐水煮鱼。',
  images: [],
  author: {
    name: '虞欣怡',
    avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
    tag: '大三',
  },
  publishedAt: '05-27 08:18',
  likeCount: 890,
  commentCount: 120,
  keyTags: ['包装精美', '分量足'],
  categoryKey: 'off-campus-shop',
};

describe('HomeReviewCard', () => {
  it('does not render save controls when the home feed has no save feature', () => {
    const html = renderToStaticMarkup(createElement(HomeReviewCard, { item: reviewItem }));

    expect(html).not.toContain('收藏');
  });

  it('keeps metadata compact and hides missing distance text', () => {
    const html = renderToStaticMarkup(createElement(HomeReviewCard, { item: reviewItem }));

    expect(html).toContain('已验证');
    expect(html).toContain('川菜');
    expect(html).toContain('¥65/人');
    expect(html).not.toContain('距离待计算');
  });

  it('does not render student grade tags next to the author', () => {
    const html = renderToStaticMarkup(createElement(HomeReviewCard, { item: reviewItem }));

    expect(html).not.toContain('大三');
  });
});
