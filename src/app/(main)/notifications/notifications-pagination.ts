import type { Notification } from '@/content/mock/notifications';
import type { NotificationsPagination } from '@/libs/api/notifications';
import type { NotificationsStatus } from './_components/NotificationsList';

export const NOTIFICATIONS_PAGE_SIZE = 10;

export function appendNotificationPage(
  currentItems: readonly Notification[],
  nextItems: readonly Notification[],
): Notification[] {
  return [...currentItems, ...nextItems];
}

export function getNextNotificationsPage(pagination: NotificationsPagination): number {
  return pagination.page + 1;
}

export function canAutoLoadNotificationsMore(args: {
  pagination: NotificationsPagination | null;
  status: NotificationsStatus;
  hasUserScrolled: boolean;
  isLoadingMore: boolean;
  hasPaginationError: boolean;
}): boolean {
  return (
    args.status === 'normal' &&
    args.hasUserScrolled &&
    args.pagination !== null &&
    args.pagination.hasMore &&
    !args.isLoadingMore &&
    !args.hasPaginationError
  );
}
