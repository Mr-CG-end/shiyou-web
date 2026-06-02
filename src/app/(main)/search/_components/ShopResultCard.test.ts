import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ShopResultCard } from './ShopResultCard';

const shop = {
  id: 'shop-1',
  name: '松瀚食堂二楼',
  thumb: '/assets/mock/search/shops/songhan-canteen.webp',
  rating: 4.6,
  pricePerPerson: '18',
  reviewCount: 126,
  location: '二楼风味档口',
};

describe('ShopResultCard', () => {
  it('makes the whole white card surface part of the detail link', () => {
    const html = renderToStaticMarkup(createElement(ShopResultCard, { item: shop }));

    expect(html).toContain('href="/store/shop-1"');
    expect(html).toContain('block rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm');
  });
});
