import type { RefObject } from 'react';
import { appCopy } from '@/content/copy';

const copy = appCopy.notificationsPage.pagination;

type Props = {
  hasMore: boolean;
  hasPaginationError: boolean;
  isLoadingMore: boolean;
  onRetry: () => void;
  sentinelRef: RefObject<HTMLDivElement | null>;
};

export function NotificationsPaginationFooter({
  hasMore,
  hasPaginationError,
  isLoadingMore,
  onRetry,
  sentinelRef,
}: Props) {
  if (hasPaginationError) {
    return (
      <div
        className="flex min-h-12 flex-col items-center justify-center gap-2 px-5 py-4 text-center"
        data-testid="notifications-pagination-error"
      >
        <p className="text-xs text-sy-text-placeholder">{copy.loadMoreFailed}</p>
        <button
          className="inline-flex h-8 items-center rounded-sy-full bg-sy-primary px-5 text-xs font-medium text-sy-primary-foreground shadow-sy-sm"
          onClick={onRetry}
          type="button"
        >
          {copy.retry}
        </button>
      </div>
    );
  }

  if (hasMore) {
    return (
      <div
        aria-label={copy.loadMoreAriaLabel}
        className="flex min-h-12 items-center justify-center py-4"
        data-testid={
          isLoadingMore
            ? 'notifications-pagination-loading-more'
            : 'notifications-pagination-sentinel'
        }
        ref={sentinelRef}
      >
        {isLoadingMore ? (
          <span className="inline-flex items-center gap-2 text-xs text-sy-text-placeholder">
            <span className="inline-block size-3 animate-spin rounded-sy-full border-2 border-sy-primary border-t-transparent" />
            {copy.loadingMore}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <p
      className="py-6 text-center text-xs text-sy-text-placeholder"
      data-testid="notifications-pagination-end-of-list"
    >
      {copy.endOfList}
    </p>
  );
}
