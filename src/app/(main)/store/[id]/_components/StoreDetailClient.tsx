'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Toast, DotLoading } from 'antd-mobile';
import { Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useCallback } from 'react';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import { appCopy } from '@/content/copy';
import type { StoreDetailData, StoreDetailReviewItem } from '@/content/mock/store-detail';
import { getStoreDetail, getStoreReviews } from '@/libs/api/store-detail';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import { GuestLoginSheet } from '../../../_components/GuestLoginSheet';
import type {
  StoreDetailSheet,
  StoreDetailStatus,
  StoreDetailViewerRole,
} from '../store-detail-state';
import {
  resolveStoreDetailStatus,
  resolveStoreHeroImageUrl,
  resolveStoreReviewPaginationFooterState,
} from '../store-detail-state';
import { StoreDetailEmptyReviews } from './StoreDetailEmptyReviews';
import { StoreDetailErrorState } from './StoreDetailErrorState';
import { StoreDetailReviewListSkeleton } from './StoreDetailReviewListSkeleton';
import { StoreDetailSkeleton } from './StoreDetailSkeleton';
import { StoreDetailUnavailable } from './StoreDetailUnavailable';
import { StoreHeroSummary } from './StoreHeroSummary';
import { StoreInfoList } from './StoreInfoList';
import { StoreReviewCard } from './StoreReviewCard';
import { StoreReviewToolbar } from './StoreReviewToolbar';
import { StoreScoreOverview } from './StoreScoreOverview';

const copy = appCopy.storeDetailPage;

function noopCleanup(): void {
  /* no-op cleanup used when review pagination observer is inactive */
}

type StoreDetailClientProps = {
  storeId: string;
  data: StoreDetailData | undefined;
  initialStatus: StoreDetailStatus;
  initialSheet: StoreDetailSheet | undefined;
  viewerRole: StoreDetailViewerRole;
};

export function StoreDetailClient({
  storeId,
  data,
  initialStatus,
  initialSheet,
  viewerRole,
}: StoreDetailClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const shouldLoadInitialReviews =
    !!data &&
    initialStatus !== 'unavailable' &&
    initialStatus !== 'loading' &&
    initialStatus !== 'error';
  const [pageStatus, setPageStatus] = useState<StoreDetailStatus>(initialStatus);
  const [sheet, setSheet] = useState<StoreDetailSheet | undefined>(initialSheet);
  // 店铺详情主体。初始来自 SSR；SSR 直连后端失败时由客户端兜底重新拉取并就地覆盖。
  const [detail, setDetail] = useState<StoreDetailData | undefined>(data);

  // 评价列表与分页相关状态
  const [reviews, setReviews] = useState<StoreDetailReviewItem[]>([]);
  const [reviewsTotal, setReviewsTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isInitialReviewsLoading, setIsInitialReviewsLoading] = useState(shouldLoadInitialReviews);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasPaginationError, setHasPaginationError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isLoadingReviewsRef = useRef(false);

  const PAGE_SIZE = 10;
  const publishReturnTo = `/publish?storeId=${storeId}`;

  const loadReviews = useCallback(
    async (targetPage: number, isInitial = false) => {
      if (isLoadingReviewsRef.current) {
        return;
      }
      isLoadingReviewsRef.current = true;
      if (isInitial) {
        setIsInitialReviewsLoading(true);
      } else {
        setIsLoadingMore(true);
      }
      setHasPaginationError(false);

      try {
        const storeReviewsQuery = { page: targetPage, size: PAGE_SIZE };
        const result = await queryClient.fetchQuery({
          queryFn: async () => {
            const storeReviews = await getStoreReviews(storeId, storeReviewsQuery);
            return storeReviews;
          },
          queryKey: queryKeys.storeReviews(storeId, storeReviewsQuery),
          staleTime: QUERY_STALE_TIME.storeReviews,
        });

        if (!result.ok) {
          setHasPaginationError(true);
          if (isInitial) {
            setPageStatus('error');
          }
          return;
        }

        const { list, hasMore: nextHasMore, total } = result.data;
        setReviews((prev) => (isInitial ? list : [...prev, ...list]));
        setReviewsTotal(total);
        setHasMore(nextHasMore);
        setPage(targetPage);

        if (isInitial) {
          if (list.length === 0) {
            setPageStatus('empty_reviews');
          } else {
            setPageStatus('normal');
          }
        }
      } finally {
        isLoadingReviewsRef.current = false;
        if (isInitial) {
          setIsInitialReviewsLoading(false);
        } else {
          setIsLoadingMore(false);
        }
      }
    },
    [queryClient, storeId],
  );

  // 客户端兜底：当 SSR 直连后端失败（pageStatus==='error'）时，浏览器侧经同源代理重新拉取店铺详情。
  // 比整页刷新更可靠——刷新只会再次走失败的 SSR；客户端请求则能恢复首屏（与评价详情页行为对齐）。
  const recoverStoreDetail = useCallback(async () => {
    setPageStatus('loading');
    const result = await getStoreDetail(storeId);
    if (!result.ok) {
      setPageStatus('error');
      return;
    }
    if (result.data === null) {
      setDetail(undefined);
      setPageStatus('unavailable');
      return;
    }
    setDetail(result.data);
    setPageStatus(resolveStoreDetailStatus(result.data));
    void loadReviews(1, true);
  }, [storeId, loadReviews]);

  // 父组件切换 URL 时同步 SSR 注入的详情，避免客户端旧值盖住新店铺数据。
  useEffect(() => {
    setDetail(data);
  }, [data]);

  // initialStatus 由服务端 searchParams 与数据可用性共同决定。当父组件因切换 URL 而重新渲染时，
  // 这里的 useEffect 把状态对齐回服务端意图，避免客户端旧状态盖住新意图。
  useEffect(() => {
    // SSR 取数失败时自动走一次客户端兜底拉取（由 recoverStoreDetail 内部接管 loading/恢复状态）。
    if (initialStatus === 'error') {
      void recoverStoreDetail();
      return;
    }
    setPageStatus(initialStatus);
    if (initialStatus !== 'unavailable' && initialStatus !== 'loading') {
      void loadReviews(1, true);
    } else {
      setIsInitialReviewsLoading(false);
    }
  }, [initialStatus, storeId, loadReviews, recoverStoreDetail]);

  // 触底加载 IntersectionObserver 监听
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || pageStatus !== 'normal' || hasPaginationError) {
      return noopCleanup;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadReviews(page + 1, false);
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoadingMore, pageStatus, hasPaginationError, page, loadReviews]);

  const showShareAction = pageStatus !== 'unavailable';
  // 「共 N 条」用评价列表接口的 total（与列表项、触底翻页同源）；列表加载前先用店铺详情的有效评价数兜底。
  const totalReviewsCount =
    pageStatus === 'empty_reviews' ? 0 : reviewsTotal || (detail?.reviewsCount ?? 0);
  const heroStore = detail
    ? {
        ...detail,
        primaryImageUrl: resolveStoreHeroImageUrl({
          hasPrimaryImage: detail.hasPrimaryImage,
          primaryImageUrl: detail.primaryImageUrl,
          reviewImageUrls: reviews.flatMap((review) => review.images),
        }),
      }
    : undefined;

  const closeSheet = () => {
    setSheet(undefined);
  };

  const handleGoReview = () => {
    if (!detail) {
      return;
    }
    if (viewerRole === 'guest') {
      setSheet('login');
      return;
    }
    router.push(`/publish?storeId=${detail.id}`);
  };

  const handleLoginConfirm = () => {
    router.push(`/login?redirect=${encodeURIComponent(publishReturnTo)}`);
  };

  const handleRetry = () => {
    if (!detail) {
      void recoverStoreDetail();
      return;
    }
    void loadReviews(1, true);
  };

  const renderReviews = () => {
    if (!detail) {
      return null;
    }
    const reviewSectionCopy = copy.reviewSection;
    if (isInitialReviewsLoading) {
      return <StoreDetailReviewListSkeleton />;
    }
    if (pageStatus === 'empty_reviews' || (pageStatus !== 'loading' && reviews.length === 0)) {
      return <StoreDetailEmptyReviews />;
    }
    const paginationFooterState = resolveStoreReviewPaginationFooterState({
      hasMore,
      hasPaginationError,
      isLoadingMore,
      reviewsCount: reviews.length,
    });
    return (
      <>
        <ul className="mt-2 divide-y divide-sy-border">
          {reviews.map((review) => (
            <StoreReviewCard key={review.id} review={review} storeName={detail.name} />
          ))}
        </ul>

        {/* 分页加载指示器 */}
        <div
          className="mt-4 flex justify-center py-2 text-[12px] text-sy-text-placeholder"
          ref={sentinelRef}
        >
          {paginationFooterState === 'loading' ? (
            <div className="flex items-center gap-1.5" aria-live="polite">
              <DotLoading color="primary" />
              <span>{reviewSectionCopy.loadingMore}</span>
            </div>
          ) : null}

          {paginationFooterState === 'error' ? (
            <button
              className="font-medium text-sy-primary transition-opacity active:opacity-70"
              onClick={() => void loadReviews(page + 1, false)}
              type="button"
            >
              {reviewSectionCopy.loadMoreFailed}
            </button>
          ) : null}

          {paginationFooterState === 'end' ? <span>{reviewSectionCopy.endOfList}</span> : null}
        </div>
      </>
    );
  };

  const showStoreContent = pageStatus === 'normal' || pageStatus === 'empty_reviews';

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <MobilePageHeader
        backLabel={copy.backLabel}
        onBack={() => {
          router.back();
        }}
        rightSlot={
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
        title={copy.navTitle}
      />

      {pageStatus === 'loading' ? <StoreDetailSkeleton /> : null}

      {pageStatus === 'error' ? <StoreDetailErrorState onRetry={handleRetry} /> : null}

      {pageStatus === 'unavailable' ? <StoreDetailUnavailable /> : null}

      {showStoreContent && detail ? (
        <div className="pb-3">
          <StoreHeroSummary onGoReview={handleGoReview} store={heroStore ?? detail} />
          <StoreScoreOverview scoreOverview={detail.scoreOverview} />
          <StoreInfoList info={detail.info} />
          <section className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm">
            <StoreReviewToolbar totalReviewsCount={totalReviewsCount} />
            {renderReviews()}
          </section>
        </div>
      ) : null}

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
