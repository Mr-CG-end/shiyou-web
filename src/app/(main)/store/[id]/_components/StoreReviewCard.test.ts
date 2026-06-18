import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { StoreDetailReviewItem } from '@/content/mock/store-detail';
import { StoreReviewCard } from './StoreReviewCard';

const review: StoreDetailReviewItem = {
  id: 'review-1',
  authorName: '测试用户',
  publishedAt: '1天前',
  verified: true,
  rating: 4.8,
  contentSummary: '评价内容',
  images: ['http://img/review-display.webp'],
  imagesTotalCount: 1,
  metrics: {
    likes: 12,
    comments: 3,
  },
};

describe('StoreReviewCard', () => {
  it('links review images to the detail page without rendering an image viewer button', () => {
    const html = renderToStaticMarkup(
      createElement(StoreReviewCard, { review, storeName: '测试店铺' }),
    );

    expect(html).toContain('href="/review/review-1"');
    expect(html).not.toContain('<button aria-label="测试店铺 评价配图 1"');
  });
});
