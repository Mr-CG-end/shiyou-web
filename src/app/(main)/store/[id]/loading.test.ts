import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import StoreDetailLoading from './loading';

describe('StoreDetailLoading', () => {
  it('renders the store detail skeleton while the route is loading', () => {
    const html = renderToStaticMarkup(createElement(StoreDetailLoading));

    expect(html).toContain('aria-label="店铺详情加载中"');
    expect(html).toContain('min-h-dvh');
  });
});
