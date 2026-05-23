'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { searchRecentHistory, searchPostsResult, searchShopsResult } from '@/content/mock/search';
import type { SearchResultType, SearchStatus } from '@/types/search';
import { HomeReviewCard } from '../_home/HomeReviewCard';
import { SearchFilterChips } from './_components/SearchFilterChips';
import { SearchHeader } from './_components/SearchHeader';
import { SearchResultNav } from './_components/SearchResultNav';
import {
  SearchEmptyState,
  SearchErrorState,
  SearchLoadingSkeleton,
} from './_components/SearchStates';
import { SearchSuggestions } from './_components/SearchSuggestions';
import { ShopResultCard } from './_components/ShopResultCard';
import { DEFAULT_SEARCH_FILTER, getMockSearchStatus } from './search-state';

const SEARCH_PATH = '/search';
const DEFAULT_RESULT_TYPE: SearchResultType = 'posts';

function parseSearchResultType(value: string | null): SearchResultType {
  return value === 'shops' ? 'shops' : DEFAULT_RESULT_TYPE;
}

export default function SearchPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<SearchStatus>('suggestions');
  const [resultType, setResultType] = useState<SearchResultType>(DEFAULT_RESULT_TYPE);
  const [activeFilter, setActiveFilter] = useState(DEFAULT_SEARCH_FILTER);
  const [recentSearches, setRecentSearches] = useState<string[]>(searchRecentHistory);
  const requestIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPendingRequest = () => {
    requestIdRef.current += 1;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const scheduleMockResult = (nextKeyword: string, delay: number) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      if (requestIdRef.current !== requestId) {
        return;
      }

      setStatus(getMockSearchStatus(nextKeyword));
      timerRef.current = null;
    }, delay);
  };

  const syncSearchUrl = (nextKeyword: string, nextType: SearchResultType) => {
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
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlKeyword = params.get('keyword')?.trim() ?? '';
    const urlType = parseSearchResultType(params.get('type'));

    setResultType(urlType);

    if (!urlKeyword) {
      return;
    }

    setKeyword(urlKeyword);
    setStatus('loading');
    setRecentSearches((prev) =>
      prev.includes(urlKeyword) ? prev : [urlKeyword, ...prev].slice(0, 10),
    );
    scheduleMockResult(urlKeyword, 0);
  }, []);

  useEffect(() => {
    setActiveFilter(DEFAULT_SEARCH_FILTER);
  }, [resultType]);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const handleKeywordChange = (val: string) => {
    setKeyword(val);

    if (!val.trim()) {
      cancelPendingRequest();
      setStatus('suggestions');
      syncSearchUrl('', resultType);
    }
  };

  const handleSearch = (searchVal: string) => {
    const val = searchVal.trim();

    if (!val) {
      cancelPendingRequest();
      setStatus('suggestions');
      syncSearchUrl('', resultType);
      return;
    }

    setKeyword(val);
    setResultType(DEFAULT_RESULT_TYPE);
    setStatus('loading');

    setRecentSearches((prev) => (prev.includes(val) ? prev : [val, ...prev].slice(0, 10)));
    syncSearchUrl(val, DEFAULT_RESULT_TYPE);
    scheduleMockResult(val, 600);
  };

  const handleClearHistory = () => {
    setRecentSearches([]);
  };

  const handleRetry = () => {
    handleSearch(keyword);
  };

  const handleTypeChange = (type: SearchResultType) => {
    setResultType(type);
    syncSearchUrl(keyword, type);

    if (status === 'normal' || status === 'empty') {
      setStatus('loading');
      scheduleMockResult(keyword, 400);
    }
  };

  const handleFilterChange = (filter: string) => {
    setActiveFilter(filter);

    if (status === 'normal' || status === 'empty') {
      setStatus('loading');
      scheduleMockResult(keyword, 300);
    }
  };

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

          <SearchFilterChips
            activeFilter={activeFilter}
            onFilterChange={handleFilterChange}
            resultType={resultType}
          />

          <div className="flex-1">
            {status === 'loading' && <SearchLoadingSkeleton resultType={resultType} />}

            {status === 'empty' && (
              <>
                <SearchEmptyState />
                <SearchSuggestions
                  onClear={handleClearHistory}
                  onSelect={handleSearch}
                  recentSearches={recentSearches}
                />
              </>
            )}

            {status === 'error' && <SearchErrorState onRetry={handleRetry} />}

            {status === 'normal' && resultType === 'posts' && (
              <div className="flex flex-col gap-4 px-5 py-3">
                {searchPostsResult.map((post) => (
                  <HomeReviewCard item={post} key={post.id} />
                ))}
              </div>
            )}

            {status === 'normal' && resultType === 'shops' && (
              <div className="flex flex-col gap-3 px-5 py-3">
                {searchShopsResult.map((shop) => (
                  <ShopResultCard item={shop} key={shop.id} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
