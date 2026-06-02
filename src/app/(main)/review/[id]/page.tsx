import type { ReviewDetailData } from '@/content/mock/review-detail';
import type { ReviewCommentsPagination } from '@/libs/api/review-detail';
import { getReviewComments, getReviewDetail } from '@/libs/api/review-detail';
import type { ReviewDetailSheet, ReviewDetailStatus } from './_components/ReviewDetailClient';
import { ReviewDetailClient } from './_components/ReviewDetailClient';

type ReviewDetailSearchParams = {
  status?: string | string[];
  viewer?: string | string[];
  sheet?: string | string[];
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseStatus(value: string | undefined): ReviewDetailStatus | undefined {
  if (value === 'loading' || value === 'empty' || value === 'error' || value === 'normal') {
    return value;
  }
  return undefined;
}

function parseSheet(value: string | undefined): ReviewDetailSheet | undefined {
  if (value === 'login' || value === 'report' || value === 'delete') {
    return value;
  }
  return undefined;
}

export default async function ReviewDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<ReviewDetailSearchParams>;
}) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;

  let initialData: ReviewDetailData | undefined;
  let initialCommentPagination: ReviewCommentsPagination | undefined;
  let resolvedStatus: ReviewDetailStatus = 'empty';

  if (/^\d+$/.test(id)) {
    const [detailResult, commentsResult] = await Promise.all([
      getReviewDetail(id),
      getReviewComments(id),
    ]);

    if (!detailResult.ok) {
      resolvedStatus = 'error';
    } else if (detailResult.data === null) {
      resolvedStatus = 'empty';
    } else {
      const comments = commentsResult.ok ? commentsResult.data.comments : [];
      const commentsCount = commentsResult.ok
        ? commentsResult.data.total
        : detailResult.data.metrics.commentsCount;
      if (commentsResult.ok) {
        initialCommentPagination = commentsResult.data.pagination;
      }
      initialData = {
        ...detailResult.data,
        metrics: {
          ...detailResult.data.metrics,
          commentsCount,
        },
        comments,
      };
      resolvedStatus = 'normal';
    }
  }

  const queryStatus = parseStatus(firstQueryValue(searchParams.status));
  const status = queryStatus ?? resolvedStatus;
  const initialSheet = parseSheet(firstQueryValue(searchParams.sheet));

  return (
    <ReviewDetailClient
      initialCommentPagination={initialCommentPagination}
      initialData={initialData}
      initialSheet={initialSheet}
      reviewId={id}
      status={status}
    />
  );
}
