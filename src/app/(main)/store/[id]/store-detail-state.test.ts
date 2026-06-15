import { describe, expect, it } from 'vitest';
import { MOCK_STORE_DETAIL } from '@/content/mock/store-detail';
import {
  isBackendShopId,
  resolveStoreHeroImageUrl,
  resolveStoreSupplementDetail,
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
  it('keeps supported sheet keys', () => {
    expect(parseStoreDetailSheet('login')).toBe('login');
    expect(parseStoreDetailSheet('supplement')).toBe('supplement');
  });

  it('rejects unknown sheet keys', () => {
    expect(parseStoreDetailSheet('report')).toBeUndefined();
    expect(parseStoreDetailSheet()).toBeUndefined();
  });
});

describe('isBackendShopId', () => {
  it('keeps positive integer ids accepted by the backend shop detail API', () => {
    expect(isBackendShopId('1')).toBe(true);
    expect(isBackendShopId('6')).toBe(true);
    expect(isBackendShopId('001')).toBe(true);
  });

  it('rejects old mock ids and non-integer path params before calling the backend', () => {
    expect(isBackendShopId('shop-1')).toBe(false);
    expect(isBackendShopId('store-retao')).toBe(false);
    expect(isBackendShopId('1.5')).toBe(false);
    expect(isBackendShopId('0')).toBe(false);
    expect(isBackendShopId('-1')).toBe(false);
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

describe('resolveStoreSupplementDetail', () => {
  it('uses existing detail data when it is available', () => {
    expect(
      resolveStoreSupplementDetail({
        detail: MOCK_STORE_DETAIL,
        sheet: 'supplement',
        storeId: '47',
      }),
    ).toBe(MOCK_STORE_DETAIL);
  });

  it('builds a blank supplement form detail for pending shop notification deep links', () => {
    expect(
      resolveStoreSupplementDetail({
        detail: undefined,
        sheet: 'supplement',
        storeId: '47',
      }),
    ).toMatchObject({
      id: '47',
      address: '',
      confirmStatus: 3,
      name: '',
      primaryImageUrl: '/assets/defaults/default-store-cover.webp',
    });
  });

  it('does not build fallback detail for non-supplement sheets', () => {
    expect(
      resolveStoreSupplementDetail({
        detail: undefined,
        sheet: 'login',
        storeId: '47',
      }),
    ).toBeUndefined();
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

describe('resolveStoreHeroImageUrl', () => {
  it('keeps the shop image when the shop detail has one', () => {
    expect(
      resolveStoreHeroImageUrl({
        hasPrimaryImage: true,
        primaryImageUrl: 'http://img/shop.webp',
        reviewImageUrls: ['http://img/review.webp'],
      }),
    ).toBe('http://img/shop.webp');
  });

  it('falls back to the first review image when the shop detail has no image', () => {
    expect(
      resolveStoreHeroImageUrl({
        hasPrimaryImage: false,
        primaryImageUrl: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
        reviewImageUrls: ['', 'http://img/review.webp'],
      }),
    ).toBe('http://img/review.webp');
  });

  it('falls back to the default store cover when there is no usable review image', () => {
    expect(
      resolveStoreHeroImageUrl({
        hasPrimaryImage: false,
        primaryImageUrl: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
        reviewImageUrls: [],
      }),
    ).toBe('/assets/defaults/default-store-cover.webp');
  });
});
