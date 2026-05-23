'use client';

import { NavBar, Toast } from 'antd-mobile';
import { ChevronLeft, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';
import { GuestLoginSheet } from '../../../_components/GuestLoginSheet';
import {
  applyStoreReviewSortAndFilters,
  areDefaultStoreReviewFilters,
  resolveStoreDetailStatus,
  STORE_DETAIL_DEFAULT_FILTERS,
  STORE_DETAIL_DEFAULT_SORT,
} from '../store-detail-state';
import type {
  StoreDetailFilters,
  StoreDetailSheet,
  StoreDetailSort,
  StoreDetailStatus,
  StoreDetailViewerRole,
} from '../store-detail-state';
import { StoreDetailEmptyReviews } from './StoreDetailEmptyReviews';
import { StoreDetailErrorState } from './StoreDetailErrorState';
import { StoreDetailNoFilterMatches } from './StoreDetailNoFilterMatches';
import { StoreDetailSkeleton } from './StoreDetailSkeleton';
import { StoreDetailUnavailable } from './StoreDetailUnavailable';
import { StoreHeroSummary } from './StoreHeroSummary';
import { StoreHotTags } from './StoreHotTags';
import { StoreInfoList } from './StoreInfoList';
import { StoreReviewCard } from './StoreReviewCard';
import { StoreReviewFilterSheet } from './StoreReviewFilterSheet';
import { StoreReviewToolbar } from './StoreReviewToolbar';
import { StoreScoreOverview } from './StoreScoreOverview';

const copy = appCopy.storeDetailPage;

type StoreDetailClientProps = {
  storeId: string;
  data: StoreDetailData | undefined;
  initialStatus: StoreDetailStatus;
  initialSheet: StoreDetailSheet | undefined;
  initialSort: StoreDetailSort;
  initialFilters: StoreDetailFilters;
  viewerRole: StoreDetailViewerRole;
};

export function StoreDetailClient({
  storeId,
  data,
  initialStatus,
  initialSheet,
  initialSort,
  initialFilters,
  viewerRole,
}: StoreDetailClientProps) {
  const router = useRouter();
  const [pageStatus, setPageStatus] = useState<StoreDetailStatus>(initialStatus);
  const [sheet, setSheet] = useState<StoreDetailSheet | undefined>(initialSheet);
  const [sort, setSort] = useState<StoreDetailSort>(initialSort);
  const [filters, setFilters] = useState<StoreDetailFilters>(initialFilters);
  const publishReturnTo = `/publish?storeId=${storeId}`;

  // initialStatus 由服务端 searchParams 与数据可用性共同决定。当父组件因切换 URL 而重新渲染时，
  // 这里的 useEffect 把状态对齐回服务端意图，避免客户端旧状态盖住新意图。
  // retry 等客户端推进状态也会被新的服务端意图覆盖；SSR 不应把已恢复页面回退到 error。
  useEffect(() => {
    setPageStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    setSort(initialSort);
    setFilters(initialFilters);
  }, [initialFilters, initialSort]);

  const visibleReviews = data ? applyStoreReviewSortAndFilters(data.reviews, sort, filters) : [];
  const hasNoFilterMatches =
    pageStatus === 'normal' &&
    Boolean(data && data.reviews.length > 0) &&
    visibleReviews.length === 0;
  const showShareAction = pageStatus !== 'unavailable';
  const totalReviewsCount = pageStatus === 'empty_reviews' ? 0 : (data?.reviewsCount ?? 0);
  const visibleReviewsCount = pageStatus === 'empty_reviews' ? 0 : visibleReviews.length;

  const closeSheet = () => {
    setSheet(undefined);
  };

  const handleGoReview = () => {
    if (!data) {
      return;
    }
    if (viewerRole === 'guest') {
      setSheet('login');
      return;
    }
    router.push(`/publish?storeId=${data.id}`);
  };

  const handleLoginConfirm = () => {
    router.push(`/login?redirect=${encodeURIComponent(publishReturnTo)}`);
  };

  const handleConfirmFilterSheet = (next: {
    sort: StoreDetailSort;
    filters: StoreDetailFilters;
  }) => {
    setSort(next.sort);
    setFilters(next.filters);
    setSheet(undefined);
  };

  const handleResetSortAndFilters = () => {
    setSort(STORE_DETAIL_DEFAULT_SORT);
    setFilters(STORE_DETAIL_DEFAULT_FILTERS);
  };

  const renderReviews = () => {
    if (!data) {
      return null;
    }
    if (pageStatus === 'empty_reviews' || data.reviews.length === 0) {
      return <StoreDetailEmptyReviews />;
    }
    if (hasNoFilterMatches) {
      return <StoreDetailNoFilterMatches onReset={handleResetSortAndFilters} />;
    }
    return (
      <ul className="mt-2 divide-y divide-sy-border">
        {visibleReviews.map((review) => (
          <StoreReviewCard key={review.id} review={review} storeName={data.name} />
        ))}
      </ul>
    );
  };

  const showStoreContent = pageStatus === 'normal' || pageStatus === 'empty_reviews';

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <div className="sticky top-0 z-50 bg-sy-bg-card/90 backdrop-blur-md">
        <NavBar
          back=""
          backIcon={
            <span aria-label={copy.backLabel} className="inline-flex" role="img">
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.9} />
            </span>
          }
          className="font-bold text-sy-text"
          onBack={() => {
            router.back();
          }}
          right={
            showShareAction ? (
              <button
                aria-label={copy.shareLabel}
                className="inline-flex size-9 items-center justify-center rounded-sy-full text-sy-text transition-colors active:bg-sy-primary-light"
                onClick={() => {
                  Toast.show({ content: copy.sharePendingToast });
                }}
                type="button"
              >
                <Share2 aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </button>
            ) : null
          }
        >
          {copy.navTitle}
        </NavBar>
      </div>

      {pageStatus === 'loading' ? <StoreDetailSkeleton /> : null}

      {pageStatus === 'error' ? (
        <StoreDetailErrorState
          onRetry={() => {
            setPageStatus(resolveStoreDetailStatus(data));
          }}
        />
      ) : null}

      {pageStatus === 'unavailable' ? <StoreDetailUnavailable /> : null}

      {showStoreContent && data ? (
        <div className="pb-3">
          <StoreHeroSummary onGoReview={handleGoReview} store={data} />
          <StoreScoreOverview scoreOverview={data.scoreOverview} />
          <StoreInfoList info={data.info} />
          <StoreHotTags tags={data.hotTags} />
          <section className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm">
            <StoreReviewToolbar
              onOpenFilterSheet={() => {
                setSheet('reviewFilter');
              }}
              showFilteredCount={!areDefaultStoreReviewFilters(filters)}
              totalReviewsCount={totalReviewsCount}
              visibleReviewsCount={visibleReviewsCount}
            />
            {renderReviews()}
          </section>
        </div>
      ) : null}

      <StoreReviewFilterSheet
        filters={filters}
        onClose={closeSheet}
        onConfirm={handleConfirmFilterSheet}
        sort={sort}
        visible={sheet === 'reviewFilter'}
      />

      <GuestLoginSheet
        closeLabel={copy.guestLogin.closeLabel}
        description={copy.guestLogin.description}
        onClose={closeSheet}
        onPrimaryAction={handleLoginConfirm}
        primaryActionLabel={copy.guestLogin.primaryAction}
        returnTo={publishReturnTo}
        secondaryActionLabel={copy.guestLogin.secondaryAction}
        title={copy.guestLogin.title}
        triggerSource={copy.guestLogin.triggerSourceGoReview}
        visible={sheet === 'login'}
      />
    </div>
  );
}
