'use client';

import { Search, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getNearbyShops } from '@/libs/api/publish-review';
import { getSearchResults } from '@/libs/api/search';
import type { SearchShopResult } from '@/types/search';
import { requestLocation } from '../../_home/home-location';
import type { PublishScopeFilter } from '../publish-review-state';
import { PublishStepHeader } from './PublishStepHeader';
import { PublishStoreCard } from './PublishStoreCard';

const copy = appCopy.publishReviewPage;
const NEARBY_SHOPS_PAGE_SIZE = 5;

type PublishStoreSearchStepProps = {
  keyword: string;
  isSchoolReady: boolean;
  searchKeyword: string;
  schoolId: number | null;
  scope: PublishScopeFilter;
  onKeywordChange: (value: string) => void;
  onScopeChange: (scope: PublishScopeFilter) => void;
  onSelectStore: (store: SearchShopResult) => void;
  onCreatePending: () => void;
  onBack: () => void;
};

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; shops: SearchShopResult[] }
  | { status: 'error' };

const SCOPE_OPTIONS: { value: PublishScopeFilter; label: string }[] = [
  { value: 'all', label: copy.storeSearch.filterScopeAll },
  { value: 'in', label: copy.storeSearch.filterScopeIn },
  { value: 'out', label: copy.storeSearch.filterScopeOut },
];

function noopCleanup(): void {
  /* no-op cleanup used when search effect is inactive */
}

// 校内/校外筛选 → 搜索接口 shopScope（in→1, out→2, all→不传）。
function scopeToShopScope(scope: PublishScopeFilter): 1 | 2 | undefined {
  if (scope === 'in') {
    return 1;
  }
  if (scope === 'out') {
    return 2;
  }
  return undefined;
}

function PublishStoreSearchNotFoundCard({ onCreate }: { onCreate: () => void }) {
  return (
    <section className="rounded-sy-lg bg-sy-primary-light/60 px-3 py-2.5 ring-1 ring-sy-primary/10">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-sy-text">
            {copy.storeSearch.notFoundCardTitle}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-sy-text-secondary">
            {copy.storeSearch.notFoundCardDescription}
          </p>
        </div>
        <button
          className="h-8 shrink-0 rounded-sy-full bg-sy-bg-card px-3 text-[12px] font-medium text-sy-primary ring-1 ring-sy-primary/20"
          onClick={onCreate}
          type="button"
        >
          {copy.storeSearch.notFoundCreateAction}
        </button>
      </div>
    </section>
  );
}

function PublishStoreSearchEmptyInline({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-sy-lg bg-sy-bg-card p-6 text-center shadow-sy-sm ring-1 ring-sy-border">
      <div className="relative size-28">
        <Image
          alt={copy.storeEmpty.illustrationAlt}
          className="object-contain opacity-90"
          fill
          sizes="112px"
          src="/assets/illustrations/publish-review/store-search-empty.webp"
        />
      </div>
      <h3 className="text-[15px] font-bold text-sy-text">{copy.storeEmpty.title}</h3>
      <p className="max-w-[260px] text-[12px] leading-5 text-sy-text-secondary">
        {copy.storeEmpty.description}
      </p>
      <button
        className="h-9 rounded-sy-full bg-sy-primary px-6 text-[13px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
        onClick={onCreate}
        type="button"
      >
        {copy.storeEmpty.createAction}
      </button>
    </div>
  );
}

function PublishStoreSearchNearbySkeleton() {
  return (
    <div
      aria-label={copy.storeSearch.nearbyLoadingLabel}
      className="flex flex-col gap-2"
      role="status"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm ring-1 ring-sy-border"
          key={`nearby-skeleton-${index}`}
        >
          <div className="h-4 w-32 animate-pulse rounded-sy-full bg-sy-primary-light" />
          <div className="mt-2 h-3 w-48 animate-pulse rounded-sy-full bg-sy-bg" />
          <div className="mt-2 h-3 w-40 animate-pulse rounded-sy-full bg-sy-bg" />
        </div>
      ))}
    </div>
  );
}

function PublishStoreSearchNearbyMessage({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <div className="rounded-sy-lg bg-sy-bg-card p-4 text-center shadow-sy-sm ring-1 ring-sy-border">
      <h3 className="text-[14px] font-semibold text-sy-text">{title}</h3>
      <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary">{description}</p>
    </div>
  );
}

export function PublishStoreSearchStep({
  keyword,
  searchKeyword,
  scope,
  onKeywordChange,
  onScopeChange,
  onSelectStore,
  onCreatePending,
  onBack,
  isSchoolReady,
  schoolId,
}: PublishStoreSearchStepProps) {
  const inputId = useId();
  const [search, setSearch] = useState<SearchState>({ status: 'idle' });
  const [nearby, setNearby] = useState<SearchState>({ status: 'idle' });
  // 「重新搜索」用：递增后触发 effect 重跑。
  const [retryToken, setRetryToken] = useState(0);
  const trimmedKeyword = searchKeyword.trim();
  const showResultsSection = trimmedKeyword.length > 0;

  useEffect(() => {
    if (trimmedKeyword.length === 0) {
      setSearch({ status: 'idle' });
      return noopCleanup;
    }
    if (!isSchoolReady) {
      return noopCleanup;
    }
    if (!schoolId) {
      setSearch({ status: 'error' });
      return noopCleanup;
    }

    let active = true;
    setSearch({ status: 'loading' });
    const shopScope = scopeToShopScope(scope);
    void (async () => {
      const result = await getSearchResults({
        keyword: trimmedKeyword,
        schoolId,
        tab: 'shop',
        ...(shopScope ? { shopScope } : {}),
      });
      if (!active) {
        return;
      }
      if (result.ok && result.data.tab === 'shop') {
        setSearch({ status: 'success', shops: result.data.shops });
        return;
      }
      setSearch({ status: 'error' });
    })();

    return () => {
      active = false;
    };
  }, [isSchoolReady, retryToken, schoolId, scope, trimmedKeyword]);

  useEffect(() => {
    if (showResultsSection) {
      setNearby({ status: 'idle' });
      return noopCleanup;
    }
    if (!isSchoolReady) {
      return noopCleanup;
    }
    if (!schoolId) {
      setNearby({ status: 'error' });
      return noopCleanup;
    }

    let active = true;
    setNearby({ status: 'loading' });
    void (async () => {
      const location = await requestLocation();
      if (!active) {
        return;
      }
      if (location.status !== 'located' || !location.coordinates) {
        setNearby({ status: 'error' });
        return;
      }
      const result = await getNearbyShops({
        latitude: location.coordinates.latitude,
        longitude: location.coordinates.longitude,
        schoolId,
        pageSize: NEARBY_SHOPS_PAGE_SIZE,
      });
      if (!active) {
        return;
      }
      if (result.ok) {
        setNearby({ status: 'success', shops: result.data.shops });
        return;
      }
      setNearby({ status: 'error' });
    })();

    return () => {
      active = false;
    };
  }, [isSchoolReady, schoolId, showResultsSection]);

  const results = search.status === 'success' ? search.shops : [];
  const nearbyShops = nearby.status === 'success' ? nearby.shops : [];

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <PublishStepHeader onBack={onBack} title={copy.navTitle} />

      <div className="px-4 pt-4 pb-3">
        <h1 className="text-[17px] font-bold text-sy-text">{copy.storeSearch.title}</h1>
      </div>

      <div className="px-4">
        <label className="relative block" htmlFor={inputId}>
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-sy-text-placeholder"
            strokeWidth={2}
          />
          <input
            aria-label={copy.storeSearch.searchAriaLabel}
            className="h-11 w-full rounded-sy-full bg-sy-bg-card pr-10 pl-9 text-[14px] text-sy-text shadow-sy-sm ring-1 ring-sy-border outline-none focus:ring-sy-primary [&::-webkit-search-cancel-button]:hidden"
            id={inputId}
            onChange={(event) => {
              onKeywordChange(event.target.value);
            }}
            placeholder={copy.storeSearch.searchPlaceholder}
            type="search"
            value={keyword}
          />
          {keyword.length > 0 ? (
            <button
              aria-label={copy.storeSearch.clearLabel}
              className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-sy-full text-sy-text-placeholder active:bg-sy-primary-light"
              onClick={() => {
                onKeywordChange('');
              }}
              type="button"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </button>
          ) : null}
        </label>
      </div>

      <div className="mt-3 flex items-center gap-2 px-4 text-[13px]">
        <span className="text-sy-text-secondary">{copy.storeSearch.filterScopeLabel}</span>
        <ul className="flex gap-2">
          {SCOPE_OPTIONS.map((option) => {
            const active = option.value === scope;
            return (
              <li key={option.value}>
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-sy-full bg-sy-primary px-3 py-1.5 text-[12px] font-medium text-sy-primary-foreground shadow-sy-sm'
                      : 'rounded-sy-full bg-sy-bg-card px-3 py-1.5 text-[12px] text-sy-text-secondary ring-1 ring-sy-border'
                  }
                  onClick={() => {
                    onScopeChange(option.value);
                  }}
                  type="button"
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-4 px-4 pb-8">
        {showResultsSection ? (
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-sy-text">
                {copy.storeSearch.resultSectionTitle}
              </h2>
              {search.status === 'success' ? (
                <span className="text-[12px] text-sy-text-placeholder">
                  {copy.storeSearch.resultCountTemplate(results.length)}
                </span>
              ) : null}
            </div>

            {search.status === 'loading' ? (
              <p className="rounded-sy-lg bg-sy-bg-card p-6 text-center text-[13px] text-sy-text-secondary shadow-sy-sm ring-1 ring-sy-border">
                {copy.storeSearch.searchingLabel}
              </p>
            ) : null}

            {search.status === 'error' ? (
              <div className="flex flex-col items-center gap-3 rounded-sy-lg bg-sy-bg-card p-6 text-center shadow-sy-sm ring-1 ring-sy-border">
                <h3 className="text-[15px] font-bold text-sy-text">
                  {copy.storeSearch.searchErrorTitle}
                </h3>
                <p className="max-w-[260px] text-[12px] leading-5 text-sy-text-secondary">
                  {copy.storeSearch.searchErrorDescription}
                </p>
                <button
                  className="h-9 rounded-sy-full bg-sy-primary px-6 text-[13px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
                  onClick={() => {
                    setRetryToken((token) => token + 1);
                  }}
                  type="button"
                >
                  {copy.storeSearch.searchErrorRetry}
                </button>
              </div>
            ) : null}

            {search.status === 'success' && results.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {results.map((store) => (
                  <li key={store.id}>
                    <PublishStoreCard onSelect={onSelectStore} store={store} />
                  </li>
                ))}
              </ul>
            ) : null}

            {search.status === 'success' && results.length === 0 ? (
              <PublishStoreSearchEmptyInline onCreate={onCreatePending} />
            ) : null}
          </section>
        ) : (
          <section className="flex flex-col gap-3">
            <PublishStoreSearchNotFoundCard onCreate={onCreatePending} />

            <div>
              <h2 className="text-[14px] font-semibold text-sy-text">
                {copy.storeSearch.nearbySectionTitle}
              </h2>
              <p className="mt-0.5 text-[12px] text-sy-text-secondary">
                {copy.storeSearch.nearbySectionDescription}
              </p>
            </div>

            {nearby.status === 'loading' ? <PublishStoreSearchNearbySkeleton /> : null}

            {nearby.status === 'error' ? (
              <PublishStoreSearchNearbyMessage
                description={copy.storeSearch.nearbyErrorDescription}
                title={copy.storeSearch.nearbyErrorTitle}
              />
            ) : null}

            {nearby.status === 'success' && nearbyShops.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {nearbyShops.map((store) => (
                  <li key={store.id}>
                    <PublishStoreCard onSelect={onSelectStore} store={store} />
                  </li>
                ))}
              </ul>
            ) : null}

            {nearby.status === 'success' && nearbyShops.length === 0 ? (
              <PublishStoreSearchNearbyMessage
                description={copy.storeSearch.nearbyEmptyDescription}
                title={copy.storeSearch.nearbyEmptyTitle}
              />
            ) : null}
          </section>
        )}
      </div>
    </div>
  );
}
