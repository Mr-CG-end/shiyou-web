import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SearchSuggestions } from './SearchSuggestions';

describe('SearchSuggestions', () => {
  it('can hide the decorative suggestion illustration on search empty state', () => {
    const html = renderToStaticMarkup(
      createElement(SearchSuggestions, {
        onClear: vi.fn(),
        onSelect: vi.fn(),
        recentSearches: ['番茄肥牛饭'],
        showIllustration: false,
      }),
    );

    expect(html).toContain('最近搜索');
    expect(html).toContain('番茄肥牛饭');
    expect(html).not.toContain('search-suggestions');
  });
});
