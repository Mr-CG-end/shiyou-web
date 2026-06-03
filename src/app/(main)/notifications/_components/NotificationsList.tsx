'use client';

import type { RefObject } from 'react';
import type { Notification } from '@/content/mock/notifications';
import type { NotificationsPagination } from '@/libs/api/notifications';
import { NotificationCard } from './NotificationCard';
import { NotificationsEmpty } from './NotificationsEmpty';
import { NotificationsErrorState } from './NotificationsErrorState';
import { NotificationsPaginationFooter } from './NotificationsPaginationFooter';
import { NotificationsSkeleton } from './NotificationsSkeleton';

export type NotificationsStatus = 'loading' | 'normal' | 'empty' | 'error';

type Props = {
  status: NotificationsStatus;
  items: Notification[];
  pagination: NotificationsPagination | null;
  isLoadingMore: boolean;
  hasPaginationError: boolean;
  isGlobalEmpty: boolean;
  isTabEmpty: boolean;
  onCardClick: (n: Notification) => void;
  onRetry: () => void;
  onLoadMoreRetry: () => void;
  sentinelRef: RefObject<HTMLDivElement | null>;
};

export function NotificationsList({
  status,
  items,
  pagination,
  isLoadingMore,
  hasPaginationError,
  isGlobalEmpty,
  isTabEmpty,
  onCardClick,
  onRetry,
  onLoadMoreRetry,
  sentinelRef,
}: Props) {
  if (status === 'loading') {
    return <NotificationsSkeleton />;
  }

  if (status === 'error') {
    return <NotificationsErrorState onRetry={onRetry} />;
  }

  if (status === 'empty' || isGlobalEmpty) {
    return <NotificationsEmpty variant="global" />;
  }

  if (isTabEmpty) {
    return <NotificationsEmpty variant="tab" />;
  }

  return (
    <ul className="flex flex-col gap-3 px-4 py-4">
      {items.map((n) => (
        <li key={n.id}>
          <NotificationCard notification={n} onClick={onCardClick} />
        </li>
      ))}
      {pagination ? (
        <li>
          <NotificationsPaginationFooter
            hasMore={pagination.hasMore}
            hasPaginationError={hasPaginationError}
            isLoadingMore={isLoadingMore}
            onRetry={onLoadMoreRetry}
            sentinelRef={sentinelRef}
          />
        </li>
      ) : null}
    </ul>
  );
}
