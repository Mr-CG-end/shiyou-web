import type { HomePagination } from '@/types/home';
import type { SearchStatus } from '@/types/search';

export const SEARCH_RESULTS_PAGE_SIZE = 20;

export function appendSearchResultPage<T>(
  currentItems: readonly T[],
  nextItems: readonly T[],
): T[] {
  return [...currentItems, ...nextItems];
}

export function getNextSearchPage(pagination: HomePagination): number {
  return pagination.page + 1;
}

export function canAutoLoadSearchMore(args: {
  hasMore: boolean;
  hasPaginationError: boolean;
  isLoadingMore: boolean;
  status: SearchStatus;
}): boolean {
  return (
    args.status === 'normal' && args.hasMore && !args.isLoadingMore && !args.hasPaginationError
  );
}
