'use client';

import { Pencil } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { appCopy } from '@/content/copy';
import { homeReviewCategories } from '@/content/mock/mobile-home';
import type { ReviewCategoryKey, ReviewFeedItem } from '@/types/home';
import { useHomeData } from './HomeDataContext';
import { HomeReviewCard } from './HomeReviewCard';

const SKELETON_KEYS = ['skeleton-row-1', 'skeleton-row-2'] as const;

function FeedSkeleton() {
  return (
    <ul
      aria-busy="true"
      aria-label={appCopy.homePage.feed.skeletonAriaLabel}
      className="space-y-3"
      data-testid="home-feed-loading"
    >
      {SKELETON_KEYS.map((key) => (
        <li key={key}>
          <div className="animate-pulse rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
            <div className="flex items-start gap-3">
              <div className="size-12 shrink-0 rounded-sy-md bg-sy-primary-light" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded-sy-sm bg-sy-primary-light" />
                <div className="h-3 w-1/2 rounded-sy-sm bg-sy-primary-light" />
              </div>
              <div className="h-4 w-10 shrink-0 rounded-sy-sm bg-sy-primary-light" />
            </div>
            <div className="mt-4 h-3 w-full rounded-sy-sm bg-sy-primary-light" />
            <div className="mt-2 h-3 w-4/5 rounded-sy-sm bg-sy-primary-light" />
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <div className="aspect-square rounded-sy-md bg-sy-primary-light" />
              <div className="aspect-square rounded-sy-md bg-sy-primary-light" />
              <div className="aspect-square rounded-sy-md bg-sy-primary-light" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function FeedEmpty(props: { activeCategory: ReviewCategoryKey }) {
  const copy = appCopy.homePage.feed;
  const message = props.activeCategory === 'overall' ? copy.emptyState : copy.emptyFilteredState;
  return (
    <div
      className="flex flex-col items-center justify-center px-6 py-16 text-center"
      data-testid="home-feed-empty"
    >
      <Image
        alt={copy.emptyIllustrationAlt}
        className="mb-5 h-auto w-44 select-none"
        height={160}
        src="/assets/illustrations/mobile-home/feed-empty.webp"
        width={240}
      />
      <p className="text-sm text-sy-text-secondary">{message}</p>
      <Link
        className="mt-4 inline-flex items-center gap-2 rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm"
        href="/publish"
      >
        <Pencil aria-hidden="true" className="size-4" strokeWidth={2} />
        {copy.publishFirstReview}
      </Link>
    </div>
  );
}

function FeedError(props: { onRetry: () => void }) {
  const copy = appCopy.homePage.feed;
  return (
    <div
      className="flex flex-col items-center justify-center px-6 py-16 text-center"
      data-testid="home-feed-error"
    >
      <Image
        alt={copy.emptyIllustrationAlt}
        className="mb-5 h-auto w-44 select-none"
        height={160}
        src="/assets/illustrations/mobile-home/feed-empty.webp"
        width={240}
      />
      <p className="text-sm text-sy-text-secondary">{copy.errorState}</p>
      <button
        className="mt-4 inline-flex items-center rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm"
        data-testid="home-feed-retry"
        onClick={props.onRetry}
        type="button"
      >
        {copy.retry}
      </button>
    </div>
  );
}

function FeedList(props: {
  hasMore: boolean;
  isLoadingMore: boolean;
  items: ReviewFeedItem[];
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}) {
  const copy = appCopy.homePage.feed;
  return (
    <>
      <ul className="space-y-3">
        {props.items.map((item) => (
          <li key={item.id}>
            <HomeReviewCard item={item} />
          </li>
        ))}
      </ul>
      {props.hasMore ? (
        <div
          aria-label={copy.pagination.loadMoreAriaLabel}
          className="flex min-h-10 items-center justify-center py-4"
          data-testid="home-feed-pagination-loading-more"
          ref={props.sentinelRef}
        >
          {props.isLoadingMore ? (
            <span className="inline-flex items-center gap-2 text-xs text-sy-text-placeholder">
              <span className="inline-block size-3 animate-spin rounded-sy-full border-2 border-sy-primary border-t-transparent" />
              {copy.pagination.loadingMore}
            </span>
          ) : null}
        </div>
      ) : (
        <p
          className="py-6 text-center text-xs text-sy-text-placeholder"
          data-testid="home-feed-pagination-end-of-list"
        >
          {copy.pagination.endOfList}
        </p>
      )}
    </>
  );
}

function renderFeedBody(args: {
  activeCategory: ReviewCategoryKey;
  errorMessage: string | null;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  items: ReviewFeedItem[];
  onRetry: () => void;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}) {
  if (args.isLoading) {
    return <FeedSkeleton />;
  }
  if (args.errorMessage) {
    return <FeedError onRetry={args.onRetry} />;
  }
  if (args.items.length === 0) {
    return <FeedEmpty activeCategory={args.activeCategory} />;
  }
  return (
    <FeedList
      hasMore={args.hasMore}
      isLoadingMore={args.isLoadingMore}
      items={args.items}
      sentinelRef={args.sentinelRef}
    />
  );
}

function CategoryChips(props: {
  activeKey: ReviewCategoryKey;
  onChange: (key: ReviewCategoryKey) => void;
}) {
  const copy = appCopy.homePage.categories;
  return (
    <nav aria-label={copy.ariaLabel}>
      <ul className="-mx-4 flex snap-x snap-proximity gap-2.5 overflow-x-auto overflow-y-hidden px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {homeReviewCategories.map((item) => {
          const active = item.id === props.activeKey;
          return (
            <li className="shrink-0 snap-start scroll-ml-4" key={item.id}>
              <button
                aria-label={copy.filterAriaLabel(item.label)}
                aria-pressed={active}
                className={`inline-flex h-9 items-center rounded-sy-lg px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sy-primary text-sy-primary-foreground'
                    : 'bg-sy-bg-card text-sy-text-secondary hover:text-sy-text'
                }`}
                onClick={() => {
                  props.onChange(item.id);
                }}
                type="button"
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function HomeFeedSection() {
  const {
    activeCategory,
    errorMessage,
    feedItems,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    loadMore,
    retryFeed,
    setActiveCategory,
  } = useHomeData();
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const copy = appCopy.homePage.feed;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (isInitialLoading || isLoadingMore || !hasMore || !sentinel) {
      return () => {
        // Keep cleanup shape stable while the observer is not active.
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [hasMore, isInitialLoading, isLoadingMore, loadMore]);

  return (
    <section aria-label={copy.ariaLabel} className="space-y-3 px-4 pb-12">
      <CategoryChips activeKey={activeCategory} onChange={setActiveCategory} />

      {renderFeedBody({
        activeCategory,
        errorMessage,
        hasMore,
        isLoading: isInitialLoading,
        isLoadingMore,
        items: feedItems,
        onRetry: retryFeed,
        sentinelRef,
      })}
    </section>
  );
}
