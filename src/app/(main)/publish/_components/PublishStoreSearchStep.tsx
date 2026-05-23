'use client';

import { Search, X } from 'lucide-react';
import Image from 'next/image';
import { useId, useMemo } from 'react';
import { appCopy } from '@/content/copy';
import {
  filterPublishStores,
  PUBLISH_RECENT_STORES,
  PUBLISH_STORE_DIRECTORY,
} from '@/content/mock/publish-review';
import type { PublishExistingStore } from '@/content/mock/publish-review';
import type { PublishScopeFilter } from '../publish-review-state';
import { PublishStepHeader } from './PublishStepHeader';
import { PublishStoreCard } from './PublishStoreCard';

const copy = appCopy.publishReviewPage;

type PublishStoreSearchStepProps = {
  keyword: string;
  scope: PublishScopeFilter;
  onKeywordChange: (value: string) => void;
  onScopeChange: (scope: PublishScopeFilter) => void;
  onSelectStore: (store: PublishExistingStore) => void;
  onCreatePending: () => void;
  onBack: () => void;
};

const SCOPE_OPTIONS: { value: PublishScopeFilter; label: string }[] = [
  { value: 'all', label: copy.storeSearch.filterScopeAll },
  { value: 'in', label: copy.storeSearch.filterScopeIn },
  { value: 'out', label: copy.storeSearch.filterScopeOut },
];

function PublishStoreSearchNotFoundCard({ onCreate }: { onCreate: () => void }) {
  return (
    <section className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ring-1 ring-sy-border">
      <div className="flex items-center gap-3">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-sy-md bg-sy-bg">
          <Image
            alt={copy.storeSearch.notFoundIllustrationAlt}
            className="object-contain"
            fill
            sizes="48px"
            src="/assets/illustrations/publish-review/store-search-empty.webp"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-sy-text">
            {copy.storeSearch.notFoundCardTitle}
          </p>
          <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary">
            {copy.storeSearch.notFoundCardDescription}
          </p>
        </div>
      </div>
      <button
        className="mt-3 h-9 w-full rounded-sy-full bg-sy-primary text-[13px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
        onClick={onCreate}
        type="button"
      >
        {copy.storeSearch.notFoundCreateAction}
      </button>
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

export function PublishStoreSearchStep({
  keyword,
  scope,
  onKeywordChange,
  onScopeChange,
  onSelectStore,
  onCreatePending,
  onBack,
}: PublishStoreSearchStepProps) {
  const inputId = useId();
  const results = useMemo(
    () => filterPublishStores(PUBLISH_STORE_DIRECTORY, keyword, scope),
    [keyword, scope],
  );
  const recentForScope = useMemo(
    () =>
      scope === 'all'
        ? PUBLISH_RECENT_STORES
        : PUBLISH_RECENT_STORES.filter((s) => s.scope === scope),
    [scope],
  );
  const showResultsSection = keyword.trim().length > 0;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <PublishStepHeader onBack={onBack} title={copy.navTitle} />

      <div className="px-4 py-3">
        <h1 className="text-[17px] font-bold text-sy-text">{copy.storeSearch.title}</h1>
        <p className="mt-1 text-[13px] text-sy-text-secondary">{copy.storeSearch.subtitle}</p>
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
            className="h-10 w-full rounded-sy-full bg-sy-bg-card pr-10 pl-9 text-[14px] text-sy-text shadow-sy-sm ring-1 ring-sy-border outline-none focus:ring-sy-primary"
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
        <ul className="flex gap-1.5">
          {SCOPE_OPTIONS.map((option) => {
            const active = option.value === scope;
            return (
              <li key={option.value}>
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-sy-full bg-sy-primary px-3 py-1 text-[12px] font-medium text-sy-primary-foreground shadow-sy-sm'
                      : 'rounded-sy-full bg-sy-bg-card px-3 py-1 text-[12px] text-sy-text-secondary ring-1 ring-sy-border'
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

      <div className="mt-3 flex flex-1 flex-col gap-4 px-4 pb-8">
        {!showResultsSection && recentForScope.length > 0 ? (
          <section>
            <h2 className="mb-2 text-[14px] font-semibold text-sy-text">
              {copy.storeSearch.recentSectionTitle}
            </h2>
            <ul className="flex flex-col gap-2">
              {recentForScope.map((store) => (
                <li key={store.id}>
                  <PublishStoreCard onSelect={onSelectStore} store={store} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {showResultsSection ? (
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-sy-text">
                {copy.storeSearch.resultSectionTitle}
              </h2>
              <span className="text-[12px] text-sy-text-placeholder">
                {copy.storeSearch.resultCountTemplate(results.length)}
              </span>
            </div>
            {results.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {results.map((store) => (
                  <li key={store.id}>
                    <PublishStoreCard onSelect={onSelectStore} store={store} />
                  </li>
                ))}
              </ul>
            ) : (
              <PublishStoreSearchEmptyInline onCreate={onCreatePending} />
            )}
          </section>
        ) : null}

        <PublishStoreSearchNotFoundCard onCreate={onCreatePending} />
      </div>
    </div>
  );
}
