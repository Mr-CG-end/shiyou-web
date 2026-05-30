import { describe, expect, it } from 'vitest';
import { MOCK_STORE_DETAIL } from '@/content/mock/store-detail';
import {
  resolveStoreReviewPaginationFooterState,
  parseStoreDetailSheet,
  parseStoreDetailStatus,
  parseStoreDetailViewerRole,
  resolveStoreDetailStatus,
} from './store-detail-state';

describe('parseStoreDetailStatus', () => {
  it('returns the value when it matches a known status', () => {
    expect(parseStoreDetailStatus('loading')).toBe('loading');
    expect(parseStoreDetailStatus('empty_reviews')).toBe('empty_reviews');
    expect(parseStoreDetailStatus('unavailable')).toBe('unavailable');
    expect(parseStoreDetailStatus('error')).toBe('error');
    expect(parseStoreDetailStatus('normal')).toBe('normal');
  });

  it('returns undefined for unknown or empty values', () => {
    expect(parseStoreDetailStatus()).toBeUndefined();
    expect(parseStoreDetailStatus('foo')).toBeUndefined();
  });
});

describe('parseStoreDetailViewerRole', () => {
  it('keeps guest and user roles', () => {
    expect(parseStoreDetailViewerRole('guest')).toBe('guest');
    expect(parseStoreDetailViewerRole('user')).toBe('user');
  });

  it('rejects roles that are out of scope (e.g. owner)', () => {
    expect(parseStoreDetailViewerRole('owner')).toBeUndefined();
    expect(parseStoreDetailViewerRole()).toBeUndefined();
  });
});

describe('parseStoreDetailSheet', () => {
  it('keeps login sheet', () => {
    expect(parseStoreDetailSheet('login')).toBe('login');
  });

  it('rejects unknown sheet keys', () => {
    expect(parseStoreDetailSheet('report')).toBeUndefined();
    expect(parseStoreDetailSheet()).toBeUndefined();
  });
});

describe('resolveStoreDetailStatus', () => {
  const baseData = MOCK_STORE_DETAIL;
  const emptyData = { ...MOCK_STORE_DETAIL, reviews: [] };
  const emptyCountData = { ...MOCK_STORE_DETAIL, reviewsCount: 0, reviews: undefined };

  it('honors the explicit query status when provided', () => {
    expect(resolveStoreDetailStatus(baseData, 'loading')).toBe('loading');
    expect(resolveStoreDetailStatus(baseData, 'normal')).toBe('normal');
  });

  it('keeps unavailable when query status requests normal but data is missing', () => {
    expect(resolveStoreDetailStatus(undefined, 'normal')).toBe('unavailable');
  });

  it('falls back to unavailable when data is missing', () => {
    expect(resolveStoreDetailStatus()).toBe('unavailable');
  });

  it('falls back to empty_reviews when there are no reviews', () => {
    expect(resolveStoreDetailStatus(emptyData)).toBe('empty_reviews');
  });

  it('falls back to empty_reviews when reviewsCount is 0', () => {
    expect(resolveStoreDetailStatus(emptyCountData)).toBe('empty_reviews');
  });

  it('falls back to normal when reviews exist', () => {
    expect(resolveStoreDetailStatus(baseData)).toBe('normal');
  });
});

describe('resolveStoreReviewPaginationFooterState', () => {
  it('shows only the loading state while fetching more reviews', () => {
    expect(
      resolveStoreReviewPaginationFooterState({
        hasMore: false,
        hasPaginationError: false,
        isLoadingMore: true,
        reviewsCount: 1,
      }),
    ).toBe('loading');
  });

  it('shows the retry state when pagination fails', () => {
    expect(
      resolveStoreReviewPaginationFooterState({
        hasMore: true,
        hasPaginationError: true,
        isLoadingMore: false,
        reviewsCount: 1,
      }),
    ).toBe('error');
  });

  it('shows the end state only when reviews exist and there is no next page', () => {
    expect(
      resolveStoreReviewPaginationFooterState({
        hasMore: false,
        hasPaginationError: false,
        isLoadingMore: false,
        reviewsCount: 1,
      }),
    ).toBe('end');
  });

  it('hides the footer when there is no pagination state to show', () => {
    expect(
      resolveStoreReviewPaginationFooterState({
        hasMore: true,
        hasPaginationError: false,
        isLoadingMore: false,
        reviewsCount: 1,
      }),
    ).toBe('idle');
  });
});
