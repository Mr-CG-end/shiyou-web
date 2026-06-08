import { ReviewDetailSkeleton } from './_components/ReviewDetailSkeleton';

export default function ReviewDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <ReviewDetailSkeleton />
    </div>
  );
}
