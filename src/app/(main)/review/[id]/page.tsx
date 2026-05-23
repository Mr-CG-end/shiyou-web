import type { ReviewViewerRole } from '@/content/mock/review-detail';
import { getMockReviewDetailById } from '@/content/mock/review-detail';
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
  const initialData = getMockReviewDetailById(id);
  const queryStatus = parseStatus(firstQueryValue(searchParams.status));
  const status = queryStatus ?? (initialData ? 'normal' : 'empty');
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
