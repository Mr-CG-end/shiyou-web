import { describe, expect, it } from 'vitest';
import { MOCK_STORE_DETAIL } from '@/content/mock/store-detail';
import {
  applyStoreReviewSortAndFilters,
  areDefaultStoreReviewFilters,
  parseStoreDetailFilters,
  parseStoreDetailSheet,
  parseStoreDetailSort,
  parseStoreDetailStatus,
  parseStoreDetailViewerRole,
  resolveStoreDetailStatus,
  STORE_DETAIL_DEFAULT_FILTERS,
} from './store-detail-state';
import type { StoreDetailFilters } from './store-detail-state';

type SampleReview = {
  id: string;
  verified: boolean;
  images: string[];
  isLatest?: boolean;
};

const sampleReviews: SampleReview[] = [
  { id: 'r1', verified: true, images: ['a'], isLatest: true },
  { id: 'r2', verified: false, images: ['b', 'c'] },
  { id: 'r3', verified: true, images: [] },
];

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
  it('keeps login and reviewFilter sheets', () => {
    expect(parseStoreDetailSheet('login')).toBe('login');
    expect(parseStoreDetailSheet('reviewFilter')).toBe('reviewFilter');
  });

  it('rejects unknown sheet keys', () => {
    expect(parseStoreDetailSheet('report')).toBeUndefined();
    expect(parseStoreDetailSheet()).toBeUndefined();
  });
});

describe('parseStoreDetailSort', () => {
  it('keeps supported sort values', () => {
    expect(parseStoreDetailSort('综合')).toBe('综合');
    expect(parseStoreDetailSort('最新')).toBe('最新');
  });

  it('rejects unsupported sort values', () => {
    expect(parseStoreDetailSort('热度')).toBeUndefined();
    expect(parseStoreDetailSort()).toBeUndefined();
  });
});

describe('parseStoreDetailFilters', () => {
  it('enables filters only for accepted truthy query values', () => {
    expect(parseStoreDetailFilters({ hasImage: '1', verifiedOnly: 'true' })).toEqual({
      hasImage: true,
      verifiedOnly: true,
    });
  });

  it('treats other query values as disabled filters', () => {
    expect(parseStoreDetailFilters({ hasImage: '0', verifiedOnly: 'false' })).toEqual(
      STORE_DETAIL_DEFAULT_FILTERS,
    );
    expect(parseStoreDetailFilters({})).toEqual(STORE_DETAIL_DEFAULT_FILTERS);
  });
});

describe('resolveStoreDetailStatus', () => {
  const baseData = MOCK_STORE_DETAIL;
  const emptyData = { ...MOCK_STORE_DETAIL, reviews: [] };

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

  it('falls back to normal when reviews exist', () => {
    expect(resolveStoreDetailStatus(baseData)).toBe('normal');
  });
});

describe('applyStoreReviewSortAndFilters', () => {
  it('returns the original order with default filters and 综合 sort', () => {
    const result = applyStoreReviewSortAndFilters(
      sampleReviews,
      '综合',
      STORE_DETAIL_DEFAULT_FILTERS,
    );
    expect(result.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
  });

  it('moves the latest review to the front when sorting by 最新', () => {
    const result = applyStoreReviewSortAndFilters(
      sampleReviews,
      '最新',
      STORE_DETAIL_DEFAULT_FILTERS,
    );
    expect(result[0]?.id).toBe('r1');
  });

  it('drops reviews without images when hasImage filter is on', () => {
    const filters: StoreDetailFilters = { hasImage: true, verifiedOnly: false };
    const result = applyStoreReviewSortAndFilters(sampleReviews, '综合', filters);
    expect(result.map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('drops unverified reviews when verifiedOnly filter is on', () => {
    const filters: StoreDetailFilters = { hasImage: false, verifiedOnly: true };
    const result = applyStoreReviewSortAndFilters(sampleReviews, '综合', filters);
    expect(result.map((r) => r.id)).toEqual(['r1', 'r3']);
  });

  it('combines hasImage and verifiedOnly filters orthogonally', () => {
    const filters: StoreDetailFilters = { hasImage: true, verifiedOnly: true };
    const result = applyStoreReviewSortAndFilters(sampleReviews, '综合', filters);
    expect(result.map((r) => r.id)).toEqual(['r1']);
  });
});

describe('areDefaultStoreReviewFilters', () => {
  it('detects the default filter snapshot', () => {
    expect(areDefaultStoreReviewFilters(STORE_DETAIL_DEFAULT_FILTERS)).toBe(true);
  });

  it('flags a non-default filter snapshot', () => {
    expect(areDefaultStoreReviewFilters({ hasImage: true, verifiedOnly: false })).toBe(false);
    expect(areDefaultStoreReviewFilters({ hasImage: false, verifiedOnly: true })).toBe(false);
  });
});
