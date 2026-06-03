'use client';

import { Toast } from 'antd-mobile';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ProfileReviewList } from '@/libs/api/profile';
import type { AuthApiResult } from '@/types/auth';
import type { ReviewFeedItem } from '@/types/home';

type ProfileReviewFeedProps = {
  fetchData: (page: number, size: number) => Promise<AuthApiResult<ProfileReviewList>>;
  renderItem: (item: ReviewFeedItem, onRemove?: (id: string) => void) => React.ReactNode;
  emptyText: string;
  emptyIllustration: string;
  emptyIllustrationAlt: string;
  emptyCtaText?: string;
  emptyCtaHref?: string;
};

type LoadState = 'loading' | 'error' | 'ready';

const PAGE_SIZE = 20;

function noopCleanup(): void {
  /* no-op cleanup used when infinite scroll is inactive */
}

function FeedSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-48 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm" />
      ))}
    </div>
  );
}

export function ProfileReviewFeed({
  fetchData,
  renderItem,
  emptyText,
  emptyIllustration,
  emptyIllustrationAlt,
  emptyCtaText,
  emptyCtaHref,
}: ProfileReviewFeedProps) {
  const copy = appCopy.profilePage.listStates;

  const [state, setState] = useState<LoadState>('loading');
  const [items, setItems] = useState<ReviewFeedItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  const mountedRef = useRef(true);
  const observerTargetRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef(false);

  const loadInitial = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    setState('loading');
    const result = await fetchData(1, PAGE_SIZE);
    if (!mountedRef.current) {
      return;
    }
    inFlightRef.current = false;
    if (result.ok) {
      setItems(result.data.items);
      setPage(1);
      setHasMore(result.data.pagination.hasMore);
      setState('ready');
      setLoadMoreError(false);
    } else {
      setState('error');
    }
  }, [fetchData]);

  const loadNextPage = useCallback(async () => {
    if (inFlightRef.current || !hasMore || loadingMore) {
      return;
    }
    inFlightRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);

    const nextPage = page + 1;
    const result = await fetchData(nextPage, PAGE_SIZE);
    if (!mountedRef.current) {
      return;
    }
    inFlightRef.current = false;
    setLoadingMore(false);

    if (result.ok) {
      setItems((prev) => [...prev, ...result.data.items]);
      setPage(nextPage);
      setHasMore(result.data.pagination.hasMore);
    } else {
      setLoadMoreError(true);
      Toast.show({ content: result.error.message });
    }
  }, [fetchData, hasMore, loadingMore, page]);

  useEffect(() => {
    mountedRef.current = true;
    void loadInitial();
    return () => {
      mountedRef.current = false;
    };
  }, [loadInitial]);

  // 触底加载更多监听
  useEffect(() => {
    if (state !== 'ready' || !hasMore || loadMoreError) {
      return noopCleanup;
    }
    const target = observerTargetRef.current;
    if (!target) {
      return noopCleanup;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(target);
    return () => {
      observer.unobserve(target);
    };
  }, [state, hasMore, loadMoreError, loadNextPage]);

  const handleRemoveItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const renderPaginationFooter = () => {
    if (loadingMore) {
      return <p className="text-xs text-sy-text-placeholder">{copy.loadingMore}</p>;
    }
    if (loadMoreError) {
      return (
        <button
          className="rounded bg-sy-primary-light px-4 py-1.5 text-xs font-medium text-sy-primary active:opacity-70"
          onClick={() => {
            void loadNextPage();
          }}
          type="button"
        >
          {copy.loadMoreError}
        </button>
      );
    }
    if (hasMore) {
      return null;
    }
    return <p className="text-xs text-sy-text-placeholder">{copy.noMore}</p>;
  };

  if (state === 'loading') {
    return <FeedSkeleton />;
  }

  if (state === 'error') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <p className="text-sm text-sy-text-secondary">{copy.loadError}</p>
        <button
          className="inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover active:scale-95"
          onClick={() => {
            void loadInitial();
          }}
          type="button"
        >
          {copy.retry}
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="relative mb-4 size-48 overflow-hidden rounded-full">
          <Image
            alt={emptyIllustrationAlt}
            className="object-contain"
            fill
            sizes="192px"
            src={emptyIllustration}
            priority
          />
        </div>
        <p className="mb-6 max-w-xs text-sm text-sy-text-secondary">{emptyText}</p>
        {emptyCtaText && emptyCtaHref ? (
          <Link
            className="inline-flex h-10 items-center rounded-sy-full bg-sy-primary px-6 text-sm font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover"
            href={emptyCtaHref}
          >
            {emptyCtaText}
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {items.map((item) => (
        <div key={item.id} className="relative">
          {renderItem(item, handleRemoveItem)}
        </div>
      ))}

      {/* 触底监测区 */}
      <div ref={observerTargetRef} className="py-4 text-center">
        {renderPaginationFooter()}
      </div>
    </div>
  );
}
