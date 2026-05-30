import type { ReviewDetailData, ReviewViewerRole } from '@/content/mock/review-detail';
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

function parseViewerRole(value: string | undefined): ReviewViewerRole | undefined {
  if (value === 'guest' || value === 'user' || value === 'owner') {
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
      initialData = {
        ...detailResult.data,
        comments: commentsResult.ok ? commentsResult.data : [],
      };
      resolvedStatus = 'normal';
    }
  }

  const queryStatus = parseStatus(firstQueryValue(searchParams.status));
  const status = queryStatus ?? resolvedStatus;
  const viewerRole =
    parseViewerRole(firstQueryValue(searchParams.viewer)) ?? initialData?.viewerRole ?? 'user';
  const initialSheet = parseSheet(firstQueryValue(searchParams.sheet));

  return (
    <ReviewDetailClient
      initialData={initialData}
      initialSheet={initialSheet}
      reviewId={id}
      status={status}
      viewerRole={viewerRole}
    />
  );
}
