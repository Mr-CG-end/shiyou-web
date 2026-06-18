'use client';

import { InfiniteScroll } from 'antd-mobile';
import { Flame, Trophy } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getReviewRankings, getShopRankings } from '@/libs/api/rankings';
import { Env } from '@/libs/Env';
import type { ReviewRankingItem, ShopRankingItem, ShopRankingPeriodType } from '@/types/ranking';
import { useCurrentSchool } from '../_school/CurrentSchoolContext';
import { RankingsHeader } from './_components/RankingsHeader';
import {
  RankingsEmptyState,
  RankingsErrorState,
  RankingsLoadingSkeleton,
  RankingsSchoolRequiredState,
} from './_components/RankingsStatusFallback';
import { ReviewRankingCard } from './_components/ReviewRankingCard';
import { ShopRankingCard } from './_components/ShopRankingCard';
import { getRankingSchoolGateStatus } from './rankings-state';

export type RankingType = 'shop_score' | 'review_hot';
export type ReviewSubType = 'hot_all' | 'weekly_selected';
type Status = 'normal' | 'loading' | 'empty' | 'error' | 'school-required';

const copy = appCopy.rankingPage;
const RANKING_PAGE_SIZE = 10;

function noopCleanup(): void {
  /* no-op cleanup used when the current ranking tab is inactive */
}

// 开发态状态覆盖：URL 上加 ?_state=empty|error|loading|normal 可手动
// 触发各类状态以便评审。仅在 Env.NODE_ENV === 'development' 下生效，生产路由行为不受影响。
function readDevStatusOverride(): Status | null {
  if (Env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return null;
  }
  const param = new URLSearchParams(window.location.search).get('_state');
  if (param === 'normal' || param === 'loading' || param === 'empty' || param === 'error') {
    return param;
  }
  return null;
}

function buildRankingQueryString({
  rankingType,
  reviewSubType,
  shopPeriodType,
}: {
  rankingType: RankingType;
  reviewSubType: ReviewSubType;
  shopPeriodType: ShopRankingPeriodType;
}) {
  const nextParams = new URLSearchParams();
  nextParams.set('type', rankingType);
  nextParams.set('subType', reviewSubType);
  nextParams.set('periodType', shopPeriodType);
  return nextParams.toString();
}

function RankingsList({
  rankingType,
  shopItems,
  reviewItems,
}: {
  rankingType: RankingType;
  shopItems: ShopRankingItem[];
  reviewItems: ReviewRankingItem[];
}) {
  if (rankingType === 'shop_score') {
    return (
      <div className="flex flex-col gap-3">
        {shopItems.map((shop) => (
          <ShopRankingCard key={shop.id} shop={shop} />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {reviewItems.map((review) => (
        <ReviewRankingCard key={review.id} review={review} />
      ))}
    </div>
  );
}

function RankingsStatusContent({
  hasMore,
  loadMore,
  onRetry,
  rankingType,
  reviewItems,
  shopItems,
  status,
}: {
  hasMore: boolean;
  loadMore: () => Promise<void>;
  onRetry: () => void;
  rankingType: RankingType;
  reviewItems: ReviewRankingItem[];
  shopItems: ShopRankingItem[];
  status: Status;
}) {
  if (status === 'error') {
    return <RankingsErrorState onRetry={onRetry} />;
  }
  if (status === 'school-required') {
    return <RankingsSchoolRequiredState />;
  }
  if (status === 'empty') {
    return <RankingsEmptyState />;
  }
  if (status === 'loading') {
    return <RankingsLoadingSkeleton />;
  }
  return (
    <>
      <RankingsList rankingType={rankingType} shopItems={shopItems} reviewItems={reviewItems} />
      <InfiniteScroll
        className="py-4 text-center text-xs text-sy-text-placeholder"
        hasMore={hasMore}
        loadMore={loadMore}
        threshold={120}
      />
    </>
  );
}

function useRankingsData({
  rankingType,
  reviewSubType,
  shopPeriodType,
}: {
  rankingType: RankingType;
  reviewSubType: ReviewSubType;
  shopPeriodType: ShopRankingPeriodType;
}) {
  const { currentSchool, isSchoolReady } = useCurrentSchool();
  const schoolId = currentSchool?.schoolId;
  const [status, setStatus] = useState<Status>('loading');
  const [shopItems, setShopItems] = useState<ShopRankingItem[]>([]);
  const [shopPage, setShopPage] = useState(1);
  const [shopHasMore, setShopHasMore] = useState(false);
  const [shopRankingName, setShopRankingName] = useState(copy.tabs.shopScore);
  const [shopCalculatedAt, setShopCalculatedAt] = useState('');
  const [reviewItems, setReviewItems] = useState<ReviewRankingItem[]>([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewHasMore, setReviewHasMore] = useState(false);
  const [reviewRankingName, setReviewRankingName] = useState(copy.tabs.reviewHot);
  const [reviewCalculatedAt, setReviewCalculatedAt] = useState('');
  const [requestVersion, setRequestVersion] = useState(0);
  const activeQueryRef = useRef({ rankingType, reviewSubType, schoolId, shopPeriodType });

  useEffect(() => {
    activeQueryRef.current = { rankingType, reviewSubType, schoolId, shopPeriodType };
  }, [rankingType, reviewSubType, schoolId, shopPeriodType]);

  useEffect(() => {
    if (rankingType !== 'shop_score') {
      return noopCleanup;
    }
    if (!isSchoolReady || schoolId === undefined) {
      setStatus(getRankingSchoolGateStatus({ isSchoolReady, schoolId }) ?? 'loading');
      return noopCleanup;
    }
    const requestSchoolId = schoolId;

    const devOverride = readDevStatusOverride();
    if (devOverride) {
      setStatus(devOverride);
      return noopCleanup;
    }

    let cancelled = false;
    setStatus('loading');
    setShopItems([]);
    setShopPage(1);
    setShopHasMore(false);

    async function loadShopRankings() {
      const result = await getShopRankings({
        page: 1,
        periodType: shopPeriodType,
        schoolId: requestSchoolId,
        size: RANKING_PAGE_SIZE,
      });
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setStatus('error');
        return;
      }
      setShopItems(result.data.items);
      setShopPage(1);
      setShopHasMore(result.data.pagination.hasMore);
      setShopRankingName(result.data.rankingInfo.rankingName);
      setShopCalculatedAt(result.data.rankingInfo.calculatedAt);
      setStatus(result.data.items.length > 0 ? 'normal' : 'empty');
    }

    void loadShopRankings();

    return () => {
      cancelled = true;
    };
  }, [isSchoolReady, rankingType, requestVersion, schoolId, shopPeriodType]);

  useEffect(() => {
    if (rankingType !== 'review_hot') {
      return noopCleanup;
    }
    if (!isSchoolReady || schoolId === undefined) {
      setStatus(getRankingSchoolGateStatus({ isSchoolReady, schoolId }) ?? 'loading');
      return noopCleanup;
    }
    const requestSchoolId = schoolId;

    const devOverride = readDevStatusOverride();
    if (devOverride) {
      setStatus(devOverride);
      return noopCleanup;
    }

    let cancelled = false;
    setStatus('loading');
    setReviewItems([]);
    setReviewPage(1);
    setReviewHasMore(false);

    const periodType = reviewSubType === 'weekly_selected' ? '7d' : '30d';

    async function loadReviewRankings() {
      const result = await getReviewRankings({
        page: 1,
        periodType,
        schoolId: requestSchoolId,
        size: RANKING_PAGE_SIZE,
      });
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setStatus('error');
        return;
      }
      setReviewItems(result.data.items);
      setReviewPage(1);
      setReviewHasMore(result.data.pagination.hasMore);
      setReviewRankingName(result.data.rankingInfo.rankingName);
      setReviewCalculatedAt(result.data.rankingInfo.calculatedAt);
      setStatus(result.data.items.length > 0 ? 'normal' : 'empty');
    }

    void loadReviewRankings();

    return () => {
      cancelled = true;
    };
  }, [isSchoolReady, rankingType, requestVersion, reviewSubType, schoolId]);

  async function loadMoreShopRankings() {
    if (schoolId === undefined) {
      return;
    }
    const nextPage = shopPage + 1;
    const requestedPeriodType = shopPeriodType;
    const requestedSchoolId = schoolId;
    const result = await getShopRankings({
      page: nextPage,
      periodType: requestedPeriodType,
      schoolId: requestedSchoolId,
      size: RANKING_PAGE_SIZE,
    });
    if (!result.ok) {
      throw new Error(result.error.message);
    }
    if (
      activeQueryRef.current.rankingType !== 'shop_score' ||
      activeQueryRef.current.shopPeriodType !== requestedPeriodType ||
      activeQueryRef.current.schoolId !== requestedSchoolId
    ) {
      return;
    }
    setShopItems((items) => [...items, ...result.data.items]);
    setShopPage(nextPage);
    setShopHasMore(result.data.pagination.hasMore);
    setShopRankingName(result.data.rankingInfo.rankingName);
    setShopCalculatedAt(result.data.rankingInfo.calculatedAt);
  }

  async function loadMoreReviewRankings() {
    if (schoolId === undefined) {
      return;
    }
    const nextPage = reviewPage + 1;
    const periodType = reviewSubType === 'weekly_selected' ? '7d' : '30d';
    const requestedReviewSubType = reviewSubType;
    const requestedSchoolId = schoolId;
    const result = await getReviewRankings({
      page: nextPage,
      periodType,
      schoolId: requestedSchoolId,
      size: RANKING_PAGE_SIZE,
    });
    if (!result.ok) {
      throw new Error(result.error.message);
    }
    if (
      activeQueryRef.current.rankingType !== 'review_hot' ||
      activeQueryRef.current.reviewSubType !== requestedReviewSubType ||
      activeQueryRef.current.schoolId !== requestedSchoolId
    ) {
      return;
    }
    setReviewItems((items) => [...items, ...result.data.items]);
    setReviewPage(nextPage);
    setReviewHasMore(result.data.pagination.hasMore);
    setReviewRankingName(result.data.rankingInfo.rankingName);
    setReviewCalculatedAt(result.data.rankingInfo.calculatedAt);
  }

  return {
    hasMore: rankingType === 'shop_score' ? shopHasMore : reviewHasMore,
    loadMore: rankingType === 'shop_score' ? loadMoreShopRankings : loadMoreReviewRankings,
    retry: () => {
      setStatus('loading');
      setRequestVersion((current) => current + 1);
    },
    reviewCalculatedAt,
    reviewItems,
    reviewRankingName,
    shopCalculatedAt,
    shopItems,
    shopRankingName,
    status,
  };
}

export function RankingsClient({
  initialRankingType = 'review_hot',
  initialReviewSubType = 'hot_all',
  initialShopPeriodType = '30d',
}: {
  initialRankingType?: RankingType;
  initialReviewSubType?: ReviewSubType;
  initialShopPeriodType?: ShopRankingPeriodType;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [rankingType, setRankingType] = useState<RankingType>(initialRankingType);
  const [reviewSubType, setReviewSubType] = useState<ReviewSubType>(initialReviewSubType);
  const [shopPeriodType, setShopPeriodType] =
    useState<ShopRankingPeriodType>(initialShopPeriodType);
  const {
    hasMore,
    loadMore,
    retry,
    reviewCalculatedAt,
    reviewItems,
    reviewRankingName,
    shopCalculatedAt,
    shopItems,
    shopRankingName,
    status,
  } = useRankingsData({ rankingType, reviewSubType, shopPeriodType });

  useEffect(() => {
    const currentQueryString =
      typeof window === 'undefined' ? '' : window.location.search.replace(/^\?/, '');
    const nextQueryString = buildRankingQueryString({
      rankingType,
      reviewSubType,
      shopPeriodType,
    });
    if (nextQueryString === currentQueryString) {
      return;
    }
    router.replace(`${pathname}?${nextQueryString}`, { scroll: false });
  }, [pathname, rankingType, reviewSubType, router, shopPeriodType]);

  const calculatedAt = rankingType === 'shop_score' ? shopCalculatedAt : reviewCalculatedAt;
  const updateTimeText = copy.updateTimeTemplate(
    calculatedAt ? calculatedAt.replace(/^\d{4}-/, '').replace(/:\d{2}$/, '') : '--',
  );

  return (
    <div className="flex min-h-screen flex-col bg-sy-bg">
      <RankingsHeader />

      <div className="relative z-10 -mt-6 flex-1 rounded-t-sy-xl bg-sy-bg-card px-4 pt-3 pb-4">
        <div className="mb-4 grid grid-cols-2 border-b border-sy-border">
          <button
            className={`relative flex flex-1 items-center justify-center gap-1 py-2.5 text-sm font-bold transition-colors ${
              rankingType === 'review_hot'
                ? 'text-sy-primary'
                : 'text-sy-text-secondary hover:text-sy-text'
            }`}
            onClick={() => {
              setRankingType('review_hot');
            }}
            type="button"
          >
            <Flame aria-hidden="true" className="size-4" strokeWidth={2} />
            <span>{reviewRankingName}</span>
            {rankingType === 'review_hot' ? (
              <div className="absolute bottom-1 left-1/2 h-0.75 w-4 -translate-x-1/2 rounded-sy-full bg-sy-primary" />
            ) : null}
          </button>
          <button
            className={`relative flex flex-1 items-center justify-center gap-1 py-2.5 text-sm font-bold transition-colors ${
              rankingType === 'shop_score'
                ? 'text-sy-primary'
                : 'text-sy-text-secondary hover:text-sy-text'
            }`}
            onClick={() => {
              setRankingType('shop_score');
            }}
            type="button"
          >
            <Trophy aria-hidden="true" className="size-4" strokeWidth={2} />
            <span>{shopRankingName}</span>
            {rankingType === 'shop_score' ? (
              <div className="absolute bottom-1 left-1/2 h-0.75 w-4 -translate-x-1/2 rounded-sy-full bg-sy-primary" />
            ) : null}
          </button>
        </div>
        {rankingType === 'review_hot' ? (
          <div className="mb-4 flex justify-center">
            <div className="inline-flex w-full max-w-[320px] gap-1 rounded-sy-full bg-sy-bg p-0.5 ring-1 ring-sy-border">
              <button
                className={`flex-1 rounded-sy-full px-3 py-1 text-sm font-medium transition-colors ${
                  reviewSubType === 'hot_all'
                    ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm'
                    : 'text-sy-text-secondary'
                }`}
                onClick={() => {
                  setReviewSubType('hot_all');
                }}
                type="button"
              >
                {copy.subTabs.hotAll}
              </button>
              <button
                className={`flex-1 rounded-sy-full px-3 py-1 text-sm font-medium transition-colors ${
                  reviewSubType === 'weekly_selected'
                    ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm'
                    : 'text-sy-text-secondary'
                }`}
                onClick={() => {
                  setReviewSubType('weekly_selected');
                }}
                type="button"
              >
                {copy.subTabs.weeklySelected}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-4 flex justify-center">
            <div className="inline-flex w-full max-w-[320px] gap-1 rounded-sy-full bg-sy-bg p-0.5 ring-1 ring-sy-border">
              <button
                className={`flex-1 rounded-sy-full px-3 py-1 text-sm font-medium transition-colors ${
                  shopPeriodType === '30d'
                    ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm'
                    : 'text-sy-text-secondary'
                }`}
                onClick={() => {
                  setShopPeriodType('30d');
                }}
                type="button"
              >
                {copy.subTabs.shopRecent30Days}
              </button>
              <button
                className={`flex-1 rounded-sy-full px-3 py-1 text-sm font-medium transition-colors ${
                  shopPeriodType === 'all'
                    ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm'
                    : 'text-sy-text-secondary'
                }`}
                onClick={() => {
                  setShopPeriodType('all');
                }}
                type="button"
              >
                {copy.subTabs.shopAll}
              </button>
            </div>
          </div>
        )}

        {/* 榜单更新信息与说明 */}
        <div className="mb-4 flex items-center justify-between px-1 text-xs text-sy-text-placeholder">
          <div className="mr-4 flex flex-1 items-center gap-1 truncate">
            <span
              aria-hidden="true"
              className="flex h-3 w-3 shrink-0 items-center justify-center rounded-sy-full border border-sy-text-placeholder text-[8px]"
            >
              i
            </span>
            <span className="truncate">
              {rankingType === 'shop_score' ? copy.rules.shopScore : copy.rules.reviewHot}
            </span>
          </div>
          <span className="shrink-0">{updateTimeText}</span>
        </div>

        <RankingsStatusContent
          hasMore={hasMore}
          loadMore={loadMore}
          onRetry={retry}
          rankingType={rankingType}
          reviewItems={reviewItems}
          shopItems={shopItems}
          status={status}
        />
      </div>
    </div>
  );
}
