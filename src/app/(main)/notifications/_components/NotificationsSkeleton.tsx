import { appCopy } from '@/content/copy';

function SkeletonCard() {
  return (
    <div className="flex items-center gap-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="size-12 shrink-0 animate-pulse rounded-full bg-sy-border" />
      <div className="flex flex-1 flex-col gap-2">
        <div className="h-4 w-3/5 animate-pulse rounded bg-sy-border" />
        <div className="h-3 w-4/5 animate-pulse rounded bg-sy-border" />
      </div>
      <div className="h-3 w-10 shrink-0 animate-pulse rounded bg-sy-border" />
    </div>
  );
}

export function NotificationsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label={appCopy.notificationsPage.states.loadingAriaLabel}
      className="flex flex-col gap-3 px-4 py-4"
      role="status"
    >
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}
