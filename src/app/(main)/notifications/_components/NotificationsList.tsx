'use client';

import type { Notification } from '@/content/mock/notifications';
import { NotificationCard } from './NotificationCard';
import { NotificationsEmpty } from './NotificationsEmpty';
import { NotificationsErrorState } from './NotificationsErrorState';
import { NotificationsSkeleton } from './NotificationsSkeleton';

export type NotificationsStatus = 'loading' | 'normal' | 'empty' | 'error';

type Props = {
  status: NotificationsStatus;
  items: Notification[];
  isGlobalEmpty: boolean;
  isTabEmpty: boolean;
  onCardClick: (n: Notification) => void;
  onRetry: () => void;
};

export function NotificationsList({
  status,
  items,
  isGlobalEmpty,
  isTabEmpty,
  onCardClick,
  onRetry,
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
    </ul>
  );
}
