import { describe, expect, it } from 'vitest';
import type { HomePagination } from '@/types/home';
import {
  appendSearchResultPage,
  canAutoLoadSearchMore,
  getNextSearchPage,
} from './search-pagination';

const pagination: HomePagination = {
  page: 1,
  pageSize: 20,
  total: 25,
  hasMore: true,
};

describe('search pagination helpers', () => {
  it('appends the next page without mutating existing result arrays', () => {
    const current = [{ id: 'review-1' }];
    const next = [{ id: 'review-2' }];

    const merged = appendSearchResultPage(current, next);

    expect(merged).toEqual([{ id: 'review-1' }, { id: 'review-2' }]);
    expect(merged).not.toBe(current);
    expect(current).toEqual([{ id: 'review-1' }]);
  });

  it('returns the next one-based page number from backend pagination', () => {
    expect(getNextSearchPage(pagination)).toBe(2);
  });

  it('only auto-loads more from a normal, idle, recoverable result list', () => {
    expect(
      canAutoLoadSearchMore({
        hasMore: true,
        hasPaginationError: false,
        isLoadingMore: false,
        status: 'normal',
      }),
    ).toBe(true);
    expect(
      canAutoLoadSearchMore({
        hasMore: true,
        hasPaginationError: true,
        isLoadingMore: false,
        status: 'normal',
      }),
    ).toBe(false);
    expect(
      canAutoLoadSearchMore({
        hasMore: true,
        hasPaginationError: false,
        isLoadingMore: true,
        status: 'normal',
      }),
    ).toBe(false);
    expect(
      canAutoLoadSearchMore({
        hasMore: true,
        hasPaginationError: false,
        isLoadingMore: false,
        status: 'error',
      }),
    ).toBe(false);
  });
});
