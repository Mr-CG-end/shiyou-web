import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appCopy } from '@/content/copy';
import { StoreDetailReviewListSkeleton } from './StoreDetailReviewListSkeleton';

describe('StoreDetailReviewListSkeleton', () => {
  it('renders an accessible placeholder for the initial reviews request', () => {
    const html = renderToStaticMarkup(createElement(StoreDetailReviewListSkeleton));

    expect(html).toContain(
      `aria-label="${appCopy.storeDetailPage.reviewSection.loadingAriaLabel}"`,
    );
    expect(html).toContain('divide-y divide-sy-border');
  });
});
