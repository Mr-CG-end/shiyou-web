'use client';

import Image from 'next/image';
import { appCopy } from '@/content/copy';
import type { SearchResultType } from '@/types/search';

export function SearchEmptyState() {
  const copy = appCopy.searchPage.empty;

  return (
    <section
      className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
      data-testid="search-feed-empty"
    >
      <Image
        alt={copy.illustrationAlt}
        className="size-40 object-contain drop-shadow-sm"
        height={160}
        src="/assets/illustrations/search/search-empty.webp"
        width={160}
      />
      <p className="text-[14px] text-sy-text-secondary">{copy.message}</p>
    </section>
  );
}

export function SearchErrorState(props: {
  message?: string;
  onRetry: () => void;
  retryLabel?: string;
}) {
  const copy = appCopy.searchPage.error;

  return (
    <section
      className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
      data-testid="search-feed-error"
    >
      <Image
        alt={copy.illustrationAlt}
        className="size-40 object-contain drop-shadow-sm"
        height={160}
        src="/assets/illustrations/search/search-error.webp"
        width={160}
      />
      <p className="text-[14px] text-sy-text-secondary">{props.message ?? copy.message}</p>
      <button
        className="mt-2 inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-6 text-[13px] font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover active:scale-95"
        data-testid="search-feed-retry"
        onClick={props.onRetry}
        type="button"
      >
        {props.retryLabel ?? copy.retry}
      </button>
    </section>
  );
}

export function SearchLoadingSkeleton({ resultType }: { resultType: SearchResultType }) {
  if (resultType === 'shops') {
    return (
      <div
        aria-busy="true"
        className="flex flex-col gap-3 px-5 py-3"
        data-testid="search-feed-loading"
      >
        {[1, 2, 3].map((i) => (
          <div
            className="flex animate-pulse items-start gap-3 rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm"
            key={i}
          >
            <div className="size-20 shrink-0 rounded-sy-md bg-sy-primary-light/50" />
            <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
              <div className="h-4 w-2/3 rounded-sy-sm bg-sy-primary-light/50" />
              <div className="h-3 w-1/2 rounded-sy-sm bg-sy-primary-light/50" />
              <div className="mt-1 h-3 w-3/4 rounded-sy-sm bg-sy-primary-light/50" />
              <div className="mt-1 h-4 w-1/3 rounded-sy-sm bg-sy-primary-light/50" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      className="flex flex-col gap-4 px-5 py-3"
      data-testid="search-feed-loading"
    >
      {[1, 2, 3].map((i) => (
        <div className="animate-pulse rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm" key={i}>
          <div className="flex items-start gap-3">
            <div className="size-12 shrink-0 rounded-sy-md bg-sy-primary-light/50" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-1/2 rounded-sy-sm bg-sy-primary-light/50" />
              <div className="h-3 w-1/3 rounded-sy-sm bg-sy-primary-light/50" />
            </div>
            <div className="w-12 space-y-2 text-right">
              <div className="ml-auto h-4 w-8 rounded-sy-sm bg-sy-primary-light/50" />
              <div className="ml-auto h-3 w-10 rounded-sy-sm bg-sy-primary-light/50" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-4 w-full rounded-sy-sm bg-sy-primary-light/50" />
            <div className="h-4 w-4/5 rounded-sy-sm bg-sy-primary-light/50" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <div className="aspect-square rounded-sy-md bg-sy-primary-light/50" />
            <div className="aspect-square rounded-sy-md bg-sy-primary-light/50" />
            <div className="aspect-square rounded-sy-md bg-sy-primary-light/50" />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-sy-full bg-sy-primary-light/50" />
              <div className="h-3 w-16 rounded-sy-sm bg-sy-primary-light/50" />
            </div>
            <div className="h-3 w-24 rounded-sy-sm bg-sy-primary-light/50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchPaginationFooter(props: {
  hasMore: boolean;
  hasPaginationError: boolean;
  isLoadingMore: boolean;
  onRetry: () => void;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}) {
  const copy = appCopy.searchPage.pagination;

  if (props.hasPaginationError) {
    return (
      <div
        className="flex min-h-12 flex-col items-center justify-center gap-2 px-5 py-4 text-center"
        data-testid="search-feed-pagination-error"
      >
        <p className="text-xs text-sy-text-placeholder">{copy.loadMoreFailed}</p>
        <button
          className="inline-flex h-8 items-center rounded-sy-full bg-sy-primary px-5 text-xs font-medium text-sy-primary-foreground shadow-sy-sm"
          data-testid="search-feed-pagination-retry"
          onClick={props.onRetry}
          type="button"
        >
          {copy.retry}
        </button>
      </div>
    );
  }

  if (props.hasMore) {
    return (
      <div
        aria-label={copy.loadMoreAriaLabel}
        className="flex min-h-12 items-center justify-center py-4"
        data-testid={
          props.isLoadingMore
            ? 'search-feed-pagination-loading-more'
            : 'search-feed-pagination-sentinel'
        }
        ref={props.sentinelRef}
      >
        {props.isLoadingMore ? (
          <span className="inline-flex items-center gap-2 text-xs text-sy-text-placeholder">
            <span className="inline-block size-3 animate-spin rounded-sy-full border-2 border-sy-primary border-t-transparent" />
            {copy.loadingMore}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <p
      className="py-6 text-center text-xs text-sy-text-placeholder"
      data-testid="search-feed-pagination-end-of-list"
    >
      {copy.endOfList}
    </p>
  );
}
