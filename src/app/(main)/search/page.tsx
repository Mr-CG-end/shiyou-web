'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getSearchResults } from '@/libs/api/search';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import type { HomePagination, ReviewFeedItem } from '@/types/home';
import type {
  SearchResultType,
  SearchReviewSort,
  SearchShopResult,
  SearchStatus,
} from '@/types/search';
import { HomeReviewCard } from '../_home/HomeReviewCard';
import { useCurrentSchool } from '../_school/CurrentSchoolContext';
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
import { shouldShowSearchSuggestions } from './search-visibility';
import { useTabSwipe } from './useTabSwipe';

const SEARCH_PATH = '/search';
const DEFAULT_RESULT_TYPE: SearchResultType = 'posts';
const DEFAULT_REVIEW_SORT: SearchReviewSort = 'comprehensive';

// 帖子 / 店铺两个分栏各自维护一份状态，使两栏可同时挂载、切换时平滑横向滑动，
// 且各自缓存数据：切到尚未加载的分栏才发起请求，加载/空/错误态下沉到分栏内部。
type SearchTabState<T> = {
  loaded: boolean;
  status: Exclude<SearchStatus, 'suggestions'>;
  items: T[];
  pagination: HomePagination | null;
  isLoadingMore: boolean;
  hasPaginationError: boolean;
};

function createInitialTabState<T>(): SearchTabState<T> {
  return {
    loaded: false,
    status: 'loading',
    items: [],
    pagination: null,
    isLoadingMore: false,
    hasPaginationError: false,
  };
}

function parseSearchResultType(value: string | null): SearchResultType {
  return value === 'shops' ? 'shops' : DEFAULT_RESULT_TYPE;
}

function parseSearchReviewSort(value: string | null): SearchReviewSort {
  if (value === 'latest' || value === 'hot') {
    return value;
  }
  return DEFAULT_REVIEW_SORT;
}

export default function SearchPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentSchool, isSchoolReady } = useCurrentSchool();
  const schoolId = currentSchool?.schoolId;
  const [keyword, setKeyword] = useState('');
  // 顶层只区分「展示建议」与「展示结果」，加载/空/错误态由各分栏自管理。
  const [status, setStatus] = useState<SearchStatus>('suggestions');
  const [resultType, setResultType] = useState<SearchResultType>(DEFAULT_RESULT_TYPE);
  const [reviewSort, setReviewSort] = useState<SearchReviewSort>(DEFAULT_REVIEW_SORT);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [postsTab, setPostsTab] = useState<SearchTabState<ReviewFeedItem>>(createInitialTabState);
  const [shopsTab, setShopsTab] = useState<SearchTabState<SearchShopResult>>(createInitialTabState);
  const postsRequestIdRef = useRef(0);
  const shopsRequestIdRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const postsScrollRef = useRef<HTMLDivElement | null>(null);
  const shopsScrollRef = useRef<HTMLDivElement | null>(null);

  const activeTab: 'review' | 'shop' = resultType === 'shops' ? 'shop' : 'review';
  const activeMeta = resultType === 'shops' ? shopsTab : postsTab;

  const syncSearchUrl = useCallback(
    (nextKeyword: string, nextType: SearchResultType, nextSort: SearchReviewSort) => {
      const params = new URLSearchParams();
      const trimmedKeyword = nextKeyword.trim();

      if (trimmedKeyword) {
        params.set('keyword', trimmedKeyword);
      }

      if (nextType !== DEFAULT_RESULT_TYPE) {
        params.set('type', nextType);
      }

      if (nextSort !== DEFAULT_REVIEW_SORT) {
        params.set('sort', nextSort);
      }

      const query = params.toString();
      router.replace(query ? `${SEARCH_PATH}?${query}` : SEARCH_PATH, { scroll: false });
    },
    [router],
  );

  const loadPosts = useCallback(
    (kw: string, sort: SearchReviewSort, page: number, mode: 'initial' | 'more') => {
      const val = kw.trim();
      if (!val) {
        return;
      }
      if (!schoolId) {
        setPostsTab({
          loaded: true,
          status: 'error',
          items: [],
          pagination: null,
          isLoadingMore: false,
          hasPaginationError: false,
        });
        return;
      }

      const requestId = postsRequestIdRef.current + 1;
      postsRequestIdRef.current = requestId;
      setPostsTab((prev) => ({
        ...prev,
        loaded: true,
        status: mode === 'initial' ? 'loading' : prev.status,
        isLoadingMore: mode === 'more',
        hasPaginationError: false,
      }));

      void (async () => {
        const result = await queryClient.fetchQuery({
          queryFn: async () => {
            const searchResult = await getSearchResults({
              keyword: val,
              schoolId,
              tab: 'review',
              page,
              pageSize: SEARCH_RESULTS_PAGE_SIZE,
              sort,
            });
            return searchResult;
          },
          queryKey: queryKeys.searchResults({
            keyword: val,
            page,
            pageSize: SEARCH_RESULTS_PAGE_SIZE,
            schoolId,
            sort,
            tab: 'review',
          }),
          staleTime: QUERY_STALE_TIME.searchResults,
        });

        if (postsRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.ok) {
          setPostsTab((prev) =>
            mode === 'initial'
              ? { ...prev, status: 'error' }
              : { ...prev, isLoadingMore: false, hasPaginationError: true },
          );
          return;
        }

        if (result.data.tab !== 'review') {
          return;
        }

        const { reviews, pagination } = result.data;
        setPostsTab((prev) => {
          const items = mode === 'initial' ? reviews : appendSearchResultPage(prev.items, reviews);
          return {
            loaded: true,
            status: items.length > 0 ? 'normal' : 'empty',
            items,
            pagination,
            isLoadingMore: false,
            hasPaginationError: false,
          };
        });
      })();
    },
    [queryClient, schoolId],
  );

  const loadShops = useCallback(
    (kw: string, sort: SearchReviewSort, page: number, mode: 'initial' | 'more') => {
      const val = kw.trim();
      if (!val) {
        return;
      }
      if (!schoolId) {
        setShopsTab({
          loaded: true,
          status: 'error',
          items: [],
          pagination: null,
          isLoadingMore: false,
          hasPaginationError: false,
        });
        return;
      }

      const requestId = shopsRequestIdRef.current + 1;
      shopsRequestIdRef.current = requestId;
      setShopsTab((prev) => ({
        ...prev,
        loaded: true,
        status: mode === 'initial' ? 'loading' : prev.status,
        isLoadingMore: mode === 'more',
        hasPaginationError: false,
      }));

      void (async () => {
        const result = await queryClient.fetchQuery({
          queryFn: async () => {
            const searchResult = await getSearchResults({
              keyword: val,
              schoolId,
              tab: 'shop',
              page,
              pageSize: SEARCH_RESULTS_PAGE_SIZE,
              sort,
            });
            return searchResult;
          },
          queryKey: queryKeys.searchResults({
            keyword: val,
            page,
            pageSize: SEARCH_RESULTS_PAGE_SIZE,
            schoolId,
            sort,
            tab: 'shop',
          }),
          staleTime: QUERY_STALE_TIME.searchResults,
        });

        if (shopsRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.ok) {
          setShopsTab((prev) =>
            mode === 'initial'
              ? { ...prev, status: 'error' }
              : { ...prev, isLoadingMore: false, hasPaginationError: true },
          );
          return;
        }

        if (result.data.tab !== 'shop') {
          return;
        }

        const { shops, pagination } = result.data;
        setShopsTab((prev) => {
          const items = mode === 'initial' ? shops : appendSearchResultPage(prev.items, shops);
          return {
            loaded: true,
            status: items.length > 0 ? 'normal' : 'empty',
            items,
            pagination,
            isLoadingMore: false,
            hasPaginationError: false,
          };
        });
      })();
    },
    [queryClient, schoolId],
  );

  // 发起一次全新搜索：让在途请求失效、重置两栏缓存，仅加载当前分栏。
  const startSearch = useCallback(
    (val: string, type: SearchResultType, sort: SearchReviewSort) => {
      postsRequestIdRef.current += 1;
      shopsRequestIdRef.current += 1;
      setPostsTab(createInitialTabState());
      setShopsTab(createInitialTabState());
      setStatus('normal');

      if (type === 'shops') {
        loadShops(val, sort, 1, 'initial');
      } else {
        loadPosts(val, sort, 1, 'initial');
      }
    },
    [loadPosts, loadShops],
  );

  const resetToSuggestions = useCallback(() => {
    postsRequestIdRef.current += 1;
    shopsRequestIdRef.current += 1;
    setStatus('suggestions');
    setPostsTab(createInitialTabState());
    setShopsTab(createInitialTabState());
  }, []);

  useEffect(() => {
    if (!isSchoolReady) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const urlKeyword = params.get('keyword')?.trim() ?? '';
    const urlType = parseSearchResultType(params.get('type'));
    const urlSort = parseSearchReviewSort(params.get('sort'));
    const storedHistory = readSearchHistory();

    setResultType(urlType);
    setReviewSort(urlSort);

    if (!urlKeyword) {
      setRecentSearches(storedHistory);
      return;
    }

    setKeyword(urlKeyword);
    const nextHistory = addSearchHistoryItem(storedHistory, urlKeyword);
    setRecentSearches(nextHistory);
    writeSearchHistory(nextHistory);
    startSearch(urlKeyword, urlType, urlSort);
  }, [isSchoolReady, startSearch]);

  const handleKeywordChange = (val: string) => {
    setKeyword(val);

    if (!val.trim()) {
      resetToSuggestions();
      syncSearchUrl('', resultType, reviewSort);
    }
  };

  const handleSearch = (searchVal: string) => {
    const val = searchVal.trim();

    if (!val) {
      resetToSuggestions();
      syncSearchUrl('', resultType, reviewSort);
      return;
    }

    setKeyword(val);
    setResultType(DEFAULT_RESULT_TYPE);
    setReviewSort(DEFAULT_REVIEW_SORT);
    setRecentSearches((prev) => {
      const nextHistory = addSearchHistoryItem(prev, val);
      writeSearchHistory(nextHistory);
      return nextHistory;
    });
    syncSearchUrl(val, DEFAULT_RESULT_TYPE, DEFAULT_REVIEW_SORT);
    startSearch(val, DEFAULT_RESULT_TYPE, DEFAULT_REVIEW_SORT);
  };

  const handleClearHistory = () => {
    setRecentSearches([]);
    writeSearchHistory([]);
  };

  const handleRetry = () => {
    if (!schoolId) {
      router.push('/');
      return;
    }
    const val = keyword.trim();
    if (!val) {
      return;
    }
    if (resultType === 'shops') {
      loadShops(val, reviewSort, 1, 'initial');
    } else {
      loadPosts(val, reviewSort, 1, 'initial');
    }
  };

  // 切换分栏：先滑动（由 resultType 驱动），目标分栏未加载过才懒加载。
  const handleTypeChange = (type: SearchResultType) => {
    setResultType(type);
    syncSearchUrl(keyword, type, reviewSort);

    const val = keyword.trim();
    if (!val) {
      return;
    }
    if (type === 'shops') {
      if (!shopsTab.loaded) {
        loadShops(val, reviewSort, 1, 'initial');
      }
    } else if (!postsTab.loaded) {
      loadPosts(val, reviewSort, 1, 'initial');
    }
  };

  const handleSortChange = (sort: SearchReviewSort) => {
    postsRequestIdRef.current += 1;
    shopsRequestIdRef.current += 1;
    setReviewSort(sort);
    setPostsTab(createInitialTabState());
    setShopsTab(createInitialTabState());
    syncSearchUrl(keyword, resultType, sort);

    const val = keyword.trim();
    if (val) {
      if (resultType === 'shops') {
        loadShops(val, sort, 1, 'initial');
      } else {
        loadPosts(val, sort, 1, 'initial');
      }
    }
  };

  // 触底加载：只对当前激活分栏生效，sentinel 渲染在激活分栏的页脚中。
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const val = keyword.trim();
    const { pagination, status: tabStatus, isLoadingMore, hasPaginationError } = activeMeta;

    if (
      !sentinel ||
      !val ||
      !pagination ||
      !canAutoLoadSearchMore({
        hasMore: pagination.hasMore,
        hasPaginationError,
        isLoadingMore,
        status: tabStatus,
      })
    ) {
      return () => {
        // 观察器未激活时保持清理函数形状稳定。
      };
    }

    const nextPage = getNextSearchPage(pagination);
    // root 指向当前分栏的内部滚动容器，使触底加载随分栏自身滚动触发。
    const scrollRoot = activeTab === 'shop' ? shopsScrollRef.current : postsScrollRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          if (activeTab === 'shop') {
            loadShops(val, reviewSort, nextPage, 'more');
          } else {
            loadPosts(val, reviewSort, nextPage, 'more');
          }
        }
      },
      { root: scrollRoot, rootMargin: '200px 0px' },
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [activeMeta, activeTab, keyword, reviewSort, loadPosts, loadShops]);

  // 手指横向拖拽切换帖子 ⇄ 店铺；滑动提交后复用 handleTypeChange 完成换栏与懒加载。
  const { containerRef, trackRef } = useTabSwipe({
    index: resultType === 'shops' ? 1 : 0,
    count: 2,
    enabled: !shouldShowSearchSuggestions(status),
    onChange: (nextIndex) => {
      handleTypeChange(nextIndex === 1 ? 'shops' : 'posts');
    },
  });

  const renderPostsPanel = () => {
    if (postsTab.status === 'loading') {
      return <SearchLoadingSkeleton resultType="posts" />;
    }
    if (postsTab.status === 'error') {
      return (
        <SearchErrorState
          message={schoolId ? undefined : appCopy.searchPage.error.schoolRequiredMessage}
          onRetry={handleRetry}
          retryLabel={schoolId ? undefined : appCopy.searchPage.error.selectSchoolAction}
        />
      );
    }
    if (postsTab.status === 'empty') {
      return <SearchEmptyState />;
    }

    const { pagination } = postsTab;
    return (
      <div className="flex flex-col gap-4 px-5 py-3">
        {postsTab.items.map((post) => (
          <HomeReviewCard item={post} key={post.id} />
        ))}
        {resultType === 'posts' && pagination ? (
          <SearchPaginationFooter
            hasMore={pagination.hasMore}
            hasPaginationError={postsTab.hasPaginationError}
            isLoadingMore={postsTab.isLoadingMore}
            onRetry={() => {
              loadPosts(keyword, reviewSort, getNextSearchPage(pagination), 'more');
            }}
            sentinelRef={sentinelRef}
          />
        ) : null}
      </div>
    );
  };

  const renderShopsPanel = () => {
    if (shopsTab.status === 'loading') {
      return <SearchLoadingSkeleton resultType="shops" />;
    }
    if (shopsTab.status === 'error') {
      return (
        <SearchErrorState
          message={schoolId ? undefined : appCopy.searchPage.error.schoolRequiredMessage}
          onRetry={handleRetry}
          retryLabel={schoolId ? undefined : appCopy.searchPage.error.selectSchoolAction}
        />
      );
    }
    if (shopsTab.status === 'empty') {
      return <SearchEmptyState />;
    }

    const { pagination } = shopsTab;
    return (
      <div className="flex flex-col gap-3 px-5 py-3">
        {shopsTab.items.map((shop) => (
          <ShopResultCard item={shop} key={shop.id} />
        ))}
        {resultType === 'shops' && pagination ? (
          <SearchPaginationFooter
            hasMore={pagination.hasMore}
            hasPaginationError={shopsTab.hasPaginationError}
            isLoadingMore={shopsTab.isLoadingMore}
            onRetry={() => {
              loadShops(keyword, reviewSort, getNextSearchPage(pagination), 'more');
            }}
            sentinelRef={sentinelRef}
          />
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-sy-bg">
      <SearchHeader
        keyword={keyword}
        onKeywordChange={handleKeywordChange}
        onSearch={handleSearch}
      />

      {shouldShowSearchSuggestions(status) && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SearchSuggestions
            onClear={handleClearHistory}
            onSelect={handleSearch}
            recentSearches={recentSearches}
          />
        </div>
      )}

      {shouldShowSearchSuggestions(status) ? null : (
        <>
          <SearchResultNav
            onSortChange={handleSortChange}
            onTypeChange={handleTypeChange}
            resultType={resultType}
            sort={reviewSort}
          />

          <div className="min-h-0 w-full flex-1 overflow-hidden" ref={containerRef}>
            <div className="flex h-full w-[200%] will-change-transform" ref={trackRef}>
              {/* 帖子面板：独立纵向滚动，避免与店铺栏共用滚动位置导致切换跳动 */}
              <div
                className="flex h-full w-1/2 shrink-0 flex-col overflow-y-auto"
                ref={postsScrollRef}
              >
                {renderPostsPanel()}
              </div>

              {/* 店铺面板：独立纵向滚动 */}
              <div
                className="flex h-full w-1/2 shrink-0 flex-col overflow-y-auto"
                ref={shopsScrollRef}
              >
                {renderShopsPanel()}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
