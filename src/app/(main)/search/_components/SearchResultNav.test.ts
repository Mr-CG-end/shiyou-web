import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SearchResultNav } from './SearchResultNav';

describe('SearchResultNav', () => {
  it('renders review result sub tabs under the posts tab', () => {
    const html = renderToStaticMarkup(
      createElement(SearchResultNav, {
        onTypeChange: vi.fn(),
        onSortChange: vi.fn(),
        resultType: 'posts',
        sort: 'comprehensive',
      }),
    );

    expect(html).toContain('帖子');
    expect(html).toContain('店铺');
    expect(html).toContain('综合');
    expect(html).toContain('最新');
    expect(html).toContain('热度');
    expect(html).not.toContain('评分高');
  });

  it('renders the same sort tabs under the shops tab as posts', () => {
    const html = renderToStaticMarkup(
      createElement(SearchResultNav, {
        onTypeChange: vi.fn(),
        onSortChange: vi.fn(),
        resultType: 'shops',
        sort: 'latest',
      }),
    );

    expect(html).toContain('综合');
    expect(html).toContain('最新');
    expect(html).toContain('热度');
    expect(html).not.toContain('评分高');
    expect(html).not.toContain('离我近');
  });

  it('marks the active post sort as pressed', () => {
    const html = renderToStaticMarkup(
      createElement(SearchResultNav, {
        onTypeChange: vi.fn(),
        onSortChange: vi.fn(),
        resultType: 'posts',
        sort: 'hot',
      }),
    );

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('热度');
  });
});
