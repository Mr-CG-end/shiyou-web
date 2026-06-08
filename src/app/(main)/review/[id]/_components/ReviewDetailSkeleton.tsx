import { appCopy } from '@/content/copy';

export function ReviewDetailSkeleton() {
  return (
    <div aria-label={appCopy.reviewDetailPage.states.loadingAriaLabel} className="p-3">
      <div className="mb-3 h-20 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <div className="flex gap-3 p-3">
          <div className="size-14 rounded-sy-md bg-sy-border" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-3/5 rounded-sy-full bg-sy-border" />
            <div className="h-3 w-4/5 rounded-sy-full bg-sy-border" />
            <div className="h-3 w-2/5 rounded-sy-full bg-sy-border" />
          </div>
        </div>
      </div>
      <div className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
        <div className="mb-4 flex items-center gap-2">
          <div className="size-10 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-28 rounded-sy-full bg-sy-border" />
        </div>
        <div className="space-y-2">
          <div className="h-4 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-11/12 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-3/5 rounded-sy-full bg-sy-border" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
        </div>
      </div>
    </div>
  );
}
