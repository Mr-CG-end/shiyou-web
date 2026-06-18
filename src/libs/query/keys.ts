import type { HomeSnapshotQuery } from '@/types/home';
import type { SearchReviewSort } from '@/types/search';

type SearchResultsQueryKeyInput = {
  keyword: string;
  page: number;
  pageSize: number;
  schoolId: number;
  sort?: SearchReviewSort;
  tab: 'review' | 'shop';
};

type StoreReviewsQueryKeyInput = {
  page: number;
  size: number;
};

export type ReviewViewerScope = 'guest' | `session:${string}` | `user:${string}`;

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entryValue]) => entryValue !== undefined && entryValue !== '')
        .toSorted(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([entryKey, entryValue]) => [entryKey, normalizeValue(entryValue)]),
    );
  }
  return value;
}

export const queryKeys = {
  comments: (reviewId: string, viewerScope: ReviewViewerScope, page: number, size: number) =>
    ['review-comments', viewerScope, reviewId, page, size] as const,
  homeReviewRankings: (schoolId: number | null, periodType: string, size: number) =>
    ['home-review-rankings', schoolId, periodType, size] as const,
  homeShopRankings: (schoolId: number | null, periodType: string, size: number) =>
    ['home-shop-rankings', schoolId, periodType, size] as const,
  homeSnapshot: (query: HomeSnapshotQuery) => ['home-snapshot', normalizeValue(query)] as const,
  profileLikes: (page: number, size: number) => ['profile-likes', page, size] as const,
  reviewDetail: (reviewId: string, viewerScope: ReviewViewerScope) =>
    ['review-detail', viewerScope, reviewId] as const,
  searchResults: (query: SearchResultsQueryKeyInput) =>
    ['search-results', normalizeValue(query)] as const,
  storeReviews: (storeId: string, query: StoreReviewsQueryKeyInput) =>
    ['store-reviews', storeId, normalizeValue(query)] as const,
} as const;
