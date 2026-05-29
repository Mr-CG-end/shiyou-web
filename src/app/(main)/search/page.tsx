'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSearchResults } from '@/libs/api/search';
import type { HomePagination, ReviewFeedItem } from '@/types/home';
import type { SearchResultType, SearchShopResult, SearchStatus } from '@/types/search';
import { HomeReviewCard } from '../_home/HomeReviewCard';
import { SearchHeader } from './_components/SearchHeader';
import { SearchResultNav } from './_components/SearchResultNav';
import {
  SearchEmptyState,
  SearchErrorState,
  SearchLoadingSkeleton,
  SearchPaginationFooter,
} from './_components/SearchStates';
import { SearchSuggestions } from './_components/SearchSuggestions';
import { ShopResultCard } from './_components/ShopResultCard';
import { addSearchHistoryItem, readSearchHistory, writeSearchHistory } from './search-history';
import {
  SEARCH_RESULTS_PAGE_SIZE,
  appendSearchResultPage,
  canAutoLoadSearchMore,
  getNextSearchPage,
} from './search-pagination';

const SEARCH_PATH = '/search';
const DEFAULT_RESULT_TYPE: SearchResultType = 'posts';

function parseSearchResultType(value: string | null): SearchResultType {
  return value === 'shops' ? 'shops' : DEFAULT_RESULT_TYPE;
}

function toSearchTab(type: SearchResultType): 'review' | 'shop' {
  return type === 'shops' ? 'shop' : 'review';
}

export default function SearchPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<SearchStatus>('suggestions');
  const [resultType, setResultType] = useState<SearchResultType>(DEFAULT_RESULT_TYPE);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [reviewItems, setReviewItems] = useState<ReviewFeedItem[]>([]);
  const [shopItems, setShopItems] = useState<SearchShopResult[]>([]);
  const [pagination, setPagination] = useState<HomePagination | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasPaginationError, setHasPaginationError] = useState(false);
  const requestIdRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const syncSearchUrl = useCallback(
    (nextKeyword: string, nextType: SearchResultType) => {
      const params = new URLSearchParams();
      const trimmedKeyword = nextKeyword.trim();

      if (trimmedKeyword) {
        params.set('keyword', trimmedKeyword);
      }

      if (nextType !== DEFAULT_RESULT_TYPE) {
        params.set('type', nextType);
      }

      const query = params.toString();
      router.replace(query ? `${SEARCH_PATH}?${query}` : SEARCH_PATH, { scroll: false });
    },
    [router],
  );

  const runSearch = useCallback((nextKeyword: string, nextType: SearchResultType) => {
    const val = nextKeyword.trim();

    if (!val) {
      requestIdRef.current += 1;
      setStatus('suggestions');
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setStatus('loading');
    setIsLoadingMore(false);
    setHasPaginationError(false);

    void (async () => {
      const result = await getSearchResults({
        keyword: val,
        tab: toSearchTab(nextType),
        page: 1,
        pageSize: SEARCH_RESULTS_PAGE_SIZE,
      });

      if (requestIdRef.current !== requestId) {
        return;
      }

      if (!result.ok) {
        setPagination(null);
        setStatus('error');
        return;
      }

      setPagination(result.data.pagination);
      if (result.data.tab === 'review') {
        setReviewItems(result.data.reviews);
        setStatus(result.data.reviews.length > 0 ? 'normal' : 'empty');
        return;
      }

      setShopItems(result.data.shops);
      setStatus(result.data.shops.length > 0 ? 'normal' : 'empty');
    })();
  }, []);

  const runLoadMore = useCallback(
    (options: { force?: boolean } = {}) => {
      const val = keyword.trim();

      if (!val || !pagination) {
        return;
      }

      if (
        !options.force &&
        !canAutoLoadSearchMore({
          hasMore: pagination.hasMore,
          hasPaginationError,
          isLoadingMore,
          status,
        })
      ) {
        return;
      }

      if (isLoadingMore || !pagination.hasMore || status !== 'normal') {
        return;
      }

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setIsLoadingMore(true);
      setHasPaginationError(false);

      void (async () => {
        const result = await getSearchResults({
          keyword: val,
          tab: toSearchTab(resultType),
          page: getNextSearchPage(pagination),
          pageSize: SEARCH_RESULTS_PAGE_SIZE,
        });

        if (requestIdRef.current !== requestId) {
          return;
        }

        setIsLoadingMore(false);

        if (!result.ok) {
          setHasPaginationError(true);
          return;
        }

        setPagination(result.data.pagination);
        setStatus('normal');

        if (result.data.tab === 'review') {
          const { reviews } = result.data;
          setReviewItems((current) => appendSearchResultPage(current, reviews));
          return;
        }

        const { shops } = result.data;
        setShopItems((current) => appendSearchResultPage(current, shops));
      })();
    },
    [hasPaginationError, isLoadingMore, keyword, pagination, resultType, status],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlKeyword = params.get('keyword')?.trim() ?? '';
    const urlType = parseSearchResultType(params.get('type'));
    const storedHistory = readSearchHistory();

    setResultType(urlType);

    if (!urlKeyword) {
      setRecentSearches(storedHistory);
      return;
    }

    setKeyword(urlKeyword);
    const nextHistory = addSearchHistoryItem(storedHistory, urlKeyword);
    setRecentSearches(nextHistory);
    writeSearchHistory(nextHistory);
    runSearch(urlKeyword, urlType);
  }, [runSearch]);

  const handleKeywordChange = (val: string) => {
    setKeyword(val);

    if (!val.trim()) {
      requestIdRef.current += 1;
      setStatus('suggestions');
      setPagination(null);
      setIsLoadingMore(false);
      setHasPaginationError(false);
      syncSearchUrl('', resultType);
    }
  };

  const handleSearch = (searchVal: string) => {
    const val = searchVal.trim();

    if (!val) {
      requestIdRef.current += 1;
      setStatus('suggestions');
      setPagination(null);
      setIsLoadingMore(false);
      setHasPaginationError(false);
      syncSearchUrl('', resultType);
      return;
    }

    setKeyword(val);
    setResultType(DEFAULT_RESULT_TYPE);
    setRecentSearches((prev) => {
      const nextHistory = addSearchHistoryItem(prev, val);
      writeSearchHistory(nextHistory);
      return nextHistory;
    });
    syncSearchUrl(val, DEFAULT_RESULT_TYPE);
    runSearch(val, DEFAULT_RESULT_TYPE);
  };

  const handleClearHistory = () => {
    setRecentSearches([]);
    writeSearchHistory([]);
  };

  const handleRetry = () => {
    runSearch(keyword, resultType);
  };

  const handleTypeChange = (type: SearchResultType) => {
    setResultType(type);
    syncSearchUrl(keyword, type);

    if (keyword.trim()) {
      runSearch(keyword, type);
    }
  };

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      !sentinel ||
      !pagination ||
      !canAutoLoadSearchMore({
        hasMore: pagination.hasMore,
        hasPaginationError,
        isLoadingMore,
        status,
      })
    ) {
      return () => {
        // Keep cleanup shape stable while the observer is inactive.
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runLoadMore();
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasPaginationError, isLoadingMore, pagination, runLoadMore, status]);

  return (
    <div className="flex flex-1 flex-col bg-sy-bg pb-10">
      <SearchHeader
        keyword={keyword}
        onKeywordChange={handleKeywordChange}
        onSearch={handleSearch}
      />

      {status === 'suggestions' && (
        <SearchSuggestions
          onClear={handleClearHistory}
          onSelect={handleSearch}
          recentSearches={recentSearches}
        />
      )}

      {status !== 'suggestions' && (
        <>
          <SearchResultNav onTypeChange={handleTypeChange} resultType={resultType} />

          <div className="flex-1">
            {status === 'loading' && <SearchLoadingSkeleton resultType={resultType} />}

            {status === 'empty' && (
              <>
                <SearchEmptyState />
                <SearchSuggestions
                  onClear={handleClearHistory}
                  onSelect={handleSearch}
                  recentSearches={recentSearches}
                  showIllustration={false}
                />
              </>
            )}

            {status === 'error' && <SearchErrorState onRetry={handleRetry} />}

            {status === 'normal' && resultType === 'posts' && (
              <div className="flex flex-col gap-4 px-5 py-3">
                {reviewItems.map((post) => (
                  <HomeReviewCard item={post} key={post.id} showDistance={false} />
                ))}
                {pagination && (
                  <SearchPaginationFooter
                    hasMore={pagination.hasMore}
                    hasPaginationError={hasPaginationError}
                    isLoadingMore={isLoadingMore}
                    onRetry={() => {
                      runLoadMore({ force: true });
                    }}
                    sentinelRef={sentinelRef}
                  />
                )}
              </div>
            )}

            {status === 'normal' && resultType === 'shops' && (
              <div className="flex flex-col gap-3 px-5 py-3">
                {shopItems.map((shop) => (
                  <ShopResultCard item={shop} key={shop.id} />
                ))}
                {pagination && (
                  <SearchPaginationFooter
                    hasMore={pagination.hasMore}
                    hasPaginationError={hasPaginationError}
                    isLoadingMore={isLoadingMore}
                    onRetry={() => {
                      runLoadMore({ force: true });
                    }}
                    sentinelRef={sentinelRef}
                  />
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
