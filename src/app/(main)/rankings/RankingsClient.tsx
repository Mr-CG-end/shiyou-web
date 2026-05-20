'use client';

import { Flame, SlidersHorizontal, Trophy } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';
import { MOCK_REVIEW_RANKING_DATA, MOCK_SHOP_RANKING_DATA } from '@/content/mock/ranking';
import { Env } from '@/libs/Env';
import { DEFAULT_RANKING_FILTERS, RankingFilterSheet } from './_components/RankingFilterSheet';
import type { RankingFilterKey, RankingFilterState } from './_components/RankingFilterSheet';
import { RankingsHeader } from './_components/RankingsHeader';
import {
  RankingsEmptyState,
  RankingsErrorState,
  RankingsLoadingSkeleton,
} from './_components/RankingsStatusFallback';
import { ReviewRankingCard } from './_components/ReviewRankingCard';
import { ShopRankingCard } from './_components/ShopRankingCard';

export type RankingType = 'shop_score' | 'review_hot';
export type ReviewSubType = 'hot_all' | 'weekly_selected';
type Status = 'normal' | 'loading' | 'empty' | 'error' | 'stale_refreshing';

const copy = appCopy.rankingPage;
const filterCopy = copy.filter;
const FILTER_KEYS: RankingFilterKey[] = ['category', 'tags', 'price', 'school', 'scope', 'type'];
const FILTER_QUERY_PARAMS: Record<RankingFilterKey, string> = {
  category: 'category',
  tags: 'tags',
  price: 'price',
  school: 'school',
  scope: 'scope',
  type: 'campusType',
};

// 开发态状态覆盖：URL 上加 ?_state=empty|error|stale_refreshing|loading|normal 可手动
// 触发各类状态以便评审。仅在 Env.NODE_ENV === 'development' 下生效，生产路由行为不受影响。
function readDevStatusOverride(): Status | null {
  if (Env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return null;
  }
  const param = new URLSearchParams(window.location.search).get('_state');
  if (
    param === 'normal' ||
    param === 'loading' ||
    param === 'empty' ||
    param === 'error' ||
    param === 'stale_refreshing'
  ) {
    return param;
  }
  return null;
}

function startStatusSimulation(setStatus: (next: Status) => void): () => void {
  const devOverride = readDevStatusOverride();
  if (devOverride) {
    setStatus(devOverride);
    return () => {
      // dev override 无需清理
    };
  }
  setStatus('loading');
  const timer = setTimeout(() => {
    setStatus('normal');
  }, 800);
  return () => {
    clearTimeout(timer);
  };
}

function areDefaultFilters(filters: RankingFilterState) {
  return FILTER_KEYS.every((key) => filters[key] === DEFAULT_RANKING_FILTERS[key]);
}

function getQuickChips(rankingType: RankingType) {
  const chips: {
    active: (filters: RankingFilterState) => boolean;
    label: string;
    nextFilters: (filters: RankingFilterState) => RankingFilterState;
  }[] = [
    {
      active: areDefaultFilters,
      label: filterCopy.quickChips.all,
      nextFilters: () => DEFAULT_RANKING_FILTERS,
    },
    {
      active: (filters) => filters.category === filterCopy.quickChips.riceSet,
      label: filterCopy.quickChips.riceSet,
      nextFilters: (filters) => ({ ...filters, category: filterCopy.quickChips.riceSet }),
    },
    {
      active: (filters) => filters.type === filterCopy.quickChips.canteenStall,
      label: filterCopy.quickChips.canteenStall,
      nextFilters: (filters) => ({ ...filters, type: filterCopy.quickChips.canteenStall }),
    },
    {
      active: (filters) => filters.type === filterCopy.quickChips.gateShop,
      label: filterCopy.quickChips.gateShop,
      nextFilters: (filters) => ({ ...filters, type: filterCopy.quickChips.gateShop }),
    },
    {
      active: (filters) => filters.category === filterCopy.quickChips.milkTeaCoffee,
      label: filterCopy.quickChips.milkTeaCoffee,
      nextFilters: (filters) => ({ ...filters, category: filterCopy.quickChips.milkTeaCoffee }),
    },
    {
      active: (filters) => filters.category === filterCopy.quickChips.lateNightSnack,
      label: filterCopy.quickChips.lateNightSnack,
      nextFilters: (filters) => ({ ...filters, category: filterCopy.quickChips.lateNightSnack }),
    },
  ];

  if (rankingType === 'review_hot') {
    chips.push({
      active: (filters) => filters.tags === filterCopy.quickChips.verifiedTagValue,
      label: filterCopy.quickChips.verified,
      nextFilters: (filters) => ({ ...filters, tags: filterCopy.quickChips.verifiedTagValue }),
    });
  }

  return chips;
}

function buildRankingQueryString({
  filters,
  rankingType,
  reviewSubType,
  searchQueryString,
}: {
  filters: RankingFilterState;
  rankingType: RankingType;
  reviewSubType: ReviewSubType;
  searchQueryString: string;
}) {
  const nextParams = new URLSearchParams(searchQueryString);
  nextParams.set('type', rankingType);
  nextParams.set('subType', reviewSubType);

  for (const key of FILTER_KEYS) {
    const queryKey = FILTER_QUERY_PARAMS[key];
    if (filters[key] === DEFAULT_RANKING_FILTERS[key]) {
      nextParams.delete(queryKey);
      continue;
    }
    nextParams.set(queryKey, filters[key]);
  }

  return nextParams.toString();
}

function RankingsList({ rankingType }: { rankingType: RankingType }) {
  if (rankingType === 'shop_score') {
    return (
      <div className="flex flex-col gap-3">
        {MOCK_SHOP_RANKING_DATA.map((shop) => (
          <ShopRankingCard key={shop.id} shop={shop} />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {MOCK_REVIEW_RANKING_DATA.map((review) => (
        <ReviewRankingCard key={review.id} review={review} />
      ))}
    </div>
  );
}

export function RankingsClient({
  initialRankingType = 'review_hot',
  initialReviewSubType = 'hot_all',
  initialFilters = DEFAULT_RANKING_FILTERS,
}: {
  initialFilters?: RankingFilterState;
  initialRankingType?: RankingType;
  initialReviewSubType?: ReviewSubType;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [rankingType, setRankingType] = useState<RankingType>(initialRankingType);
  const [reviewSubType, setReviewSubType] = useState<ReviewSubType>(initialReviewSubType);
  const [filters, setFilters] = useState<RankingFilterState>(initialFilters);
  const [filterVisible, setFilterVisible] = useState(false);
  const [status, setStatus] = useState<Status>('loading');

  // 模拟加载网络请求（含开发态状态覆盖，见 startStatusSimulation）
  useEffect(() => startStatusSimulation(setStatus), [rankingType, reviewSubType, filters]);

  useEffect(() => {
    const currentQueryString =
      typeof window === 'undefined' ? '' : window.location.search.replace(/^\?/, '');
    const nextQueryString = buildRankingQueryString({
      filters,
      rankingType,
      reviewSubType,
      searchQueryString: currentQueryString,
    });
    if (nextQueryString === currentQueryString) {
      return;
    }
    router.replace(`${pathname}?${nextQueryString}`, { scroll: false });
  }, [filters, pathname, rankingType, reviewSubType, router]);

  const showList = status === 'normal' || status === 'stale_refreshing';
  const quickChips = getQuickChips(rankingType);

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
            <span>{copy.tabs.reviewHot}</span>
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
            <span>{copy.tabs.shopScore}</span>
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
        ) : null}

        {/* 顶栏筛选 chips（跨维度快捷入口） + 打开筛选面板 */}
        <div className="mb-4 flex items-center gap-2 overflow-x-auto py-1">
          {quickChips.map((chip) => {
            const active = chip.active(filters);
            return (
              <button
                aria-label={copy.chipFilterAriaLabel(chip.label)}
                className={`shrink-0 rounded-sy-full px-3 py-1.5 text-xs transition-colors ${
                  active
                    ? 'border border-sy-primary bg-sy-primary-light font-medium text-sy-primary'
                    : 'border border-transparent bg-sy-bg-card text-sy-text-secondary shadow-sy-sm'
                }`}
                key={chip.label}
                onClick={() => {
                  setFilters((prev) => chip.nextFilters(prev));
                }}
                type="button"
              >
                {chip.label}
              </button>
            );
          })}
          <button
            className="flex shrink-0 items-center gap-1 rounded-sy-full bg-sy-bg-card px-3 py-1.5 text-xs text-sy-text-secondary shadow-sy-sm"
            onClick={() => {
              setFilterVisible(true);
            }}
            type="button"
          >
            {copy.filter.more}
            <SlidersHorizontal aria-hidden="true" className="size-3" strokeWidth={2} />
          </button>
        </div>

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
          <span className="shrink-0">{copy.updateTimeTemplate('05-15 10:00')}</span>
        </div>

        {status === 'error' ? (
          <RankingsErrorState
            onRetry={() => {
              setStatus('loading');
            }}
          />
        ) : null}

        {status === 'stale_refreshing' ? (
          <div className="mb-4 rounded-sy-lg bg-sy-primary-light py-2 text-center text-xs text-sy-primary">
            {copy.staleRefreshing}
          </div>
        ) : null}

        {status === 'empty' ? <RankingsEmptyState /> : null}

        {status === 'loading' ? <RankingsLoadingSkeleton /> : null}

        {showList ? <RankingsList rankingType={rankingType} /> : null}
      </div>

      <RankingFilterSheet
        filters={filters}
        onApply={setFilters}
        onClose={() => {
          setFilterVisible(false);
        }}
        visible={filterVisible}
      />
    </div>
  );
}
