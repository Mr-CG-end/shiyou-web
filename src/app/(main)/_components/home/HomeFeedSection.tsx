'use client';

import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { homeReviewCategories, homeReviewFeed } from '@/content/mock/mobile-home';
import type { ReviewCategoryKey, ReviewFeedItem } from '@/content/mock/mobile-home';
import { useHomeLocation } from './HomeLocationContext';
import { HomeReviewCard } from './HomeReviewCard';

/** 需求 2.14：信息流分页，每次 20 条；当前 mock 数据较少，先用 4 模拟分页效果。 */
const PAGE_SIZE = 4;

/** 首次加载与切分类时模拟一次骨架屏停留时长（ms）。 */
const SKELETON_DELAY_MS = 400;

const SKELETON_KEYS = ['skeleton-row-1', 'skeleton-row-2'] as const;

function filterByCategory(items: ReviewFeedItem[], key: ReviewCategoryKey): ReviewFeedItem[] {
  if (key === 'hot') {
    return items.toSorted((a, b) => b.likeCount + b.commentCount - (a.likeCount + a.commentCount));
  }
  if (key === 'latest') {
    // mock 数据没有真实时间戳；保持当前数据顺序作为最新展示，真接口接入后改为按 publishedAt 排序
    return items;
  }
  return items.filter((item) => item.categoryKey === key);
}

function FeedSkeleton() {
  return (
    <ul aria-busy="true" aria-label={appCopy.homePage.feed.skeletonAriaLabel} className="space-y-3">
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
  const message =
    props.activeCategory === 'hot' || props.activeCategory === 'latest'
      ? copy.emptyState
      : copy.emptyFilteredState;
  return (
    <div className="flex flex-col items-center justify-center py-16">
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

function FeedList(props: {
  items: ReviewFeedItem[];
  hasMore: boolean;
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
          className="flex items-center justify-center py-4"
          ref={props.sentinelRef}
        >
          <span className="inline-flex items-center gap-2 text-xs text-sy-text-placeholder">
            <span className="inline-block size-3 animate-spin rounded-sy-full border-2 border-sy-primary border-t-transparent" />
            {copy.pagination.loadingMore}
          </span>
        </div>
      ) : (
        <p className="py-6 text-center text-xs text-sy-text-placeholder">
          {copy.pagination.endOfList}
        </p>
      )}
    </>
  );
}

function renderFeedBody(args: {
  isLoading: boolean;
  items: ReviewFeedItem[];
  activeCategory: ReviewCategoryKey;
  hasMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}) {
  if (args.isLoading) {
    return <FeedSkeleton />;
  }
  if (args.items.length === 0) {
    return <FeedEmpty activeCategory={args.activeCategory} />;
  }
  return <FeedList hasMore={args.hasMore} items={args.items} sentinelRef={args.sentinelRef} />;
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
  const { selectedUniversityId } = useHomeLocation();
  const [activeCategory, setActiveCategory] = useState<ReviewCategoryKey>('hot');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(true);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const copy = appCopy.homePage.feed;
  const filtered = filterByCategory(homeReviewFeed, activeCategory);
  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  // 切换分类或学校时，重置分页并模拟骨架屏
  useEffect(() => {
    setIsLoading(true);
    setVisibleCount(PAGE_SIZE);
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, SKELETON_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeCategory, selectedUniversityId]);

  // IntersectionObserver 触底自动加载下一页
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (isLoading || !hasMore || !sentinel) {
      return () => {
        // 条件未达成时不创建 observer；保持 cleanup 形态一致，便于 useEffect 在依赖变化时统一处理。
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filtered.length));
        }
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [isLoading, hasMore, filtered.length]);

  return (
    <section aria-label={copy.ariaLabel} className="space-y-3 px-4 pb-12">
      <CategoryChips activeKey={activeCategory} onChange={setActiveCategory} />

      {renderFeedBody({
        isLoading,
        items: visibleItems,
        activeCategory,
        hasMore,
        sentinelRef,
      })}
    </section>
  );
}
