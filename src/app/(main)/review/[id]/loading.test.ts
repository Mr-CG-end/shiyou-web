import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ReviewDetailLoading from './loading';

describe('ReviewDetailLoading', () => {
  it('renders an image-free skeleton while the route is loading', () => {
    const html = renderToStaticMarkup(createElement(ReviewDetailLoading));

    expect(html).toContain('aria-label="评价详情加载中"');
    expect(html).toContain('min-h-dvh');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('/assets/mock/');
  });
});
