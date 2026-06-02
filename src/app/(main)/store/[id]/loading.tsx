import { StoreDetailSkeleton } from './_components/StoreDetailSkeleton';

export default function StoreDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <StoreDetailSkeleton />
    </div>
  );
}
