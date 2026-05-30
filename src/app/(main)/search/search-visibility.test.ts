import { describe, expect, it } from 'vitest';
import { shouldShowSearchSuggestions } from './search-visibility';

describe('search visibility helpers', () => {
  it('shows recent searches only before a submitted keyword has results state', () => {
    expect(shouldShowSearchSuggestions('suggestions')).toBe(true);
    expect(shouldShowSearchSuggestions('loading')).toBe(false);
    expect(shouldShowSearchSuggestions('normal')).toBe(false);
    expect(shouldShowSearchSuggestions('empty')).toBe(false);
    expect(shouldShowSearchSuggestions('error')).toBe(false);
  });
});
