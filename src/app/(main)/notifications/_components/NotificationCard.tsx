'use client';

import { ChevronRight } from 'lucide-react';
import { appCopy } from '@/content/copy';
import { resolveNotificationClickAction } from '@/content/mock/notifications';
import type { Notification } from '@/content/mock/notifications';
import { NotificationTypeIcon } from './NotificationTypeIcon';

type Props = {
  notification: Notification;
  onClick: (n: Notification) => void;
};

function getCardAriaLabel(
  notification: Notification,
  action: ReturnType<typeof resolveNotificationClickAction>,
): string {
  if (action.href !== null) {
    return appCopy.notificationsPage.cardEnterAriaLabel(notification.title);
  }
  if (action.shouldMarkAsRead) {
    return appCopy.notificationsPage.cardMarkReadAriaLabel(notification.title);
  }
  return notification.title;
}

export function NotificationCard({ notification, onClick }: Props) {
  const action = resolveNotificationClickAction(notification);
  const interactive = action.href !== null || action.shouldMarkAsRead;
  const ariaLabel = getCardAriaLabel(notification, action);

  const content = (
    <>
      {!notification.read_status && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-2 size-2 -translate-y-1/2 rounded-full bg-sy-primary"
        />
      )}
      <NotificationTypeIcon className="shrink-0" type={notification.type} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-sy-text">{notification.title}</span>
        <span className="line-clamp-2 text-xs text-sy-text-secondary">{notification.content}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="text-xs text-sy-text-placeholder">{notification.time_display}</span>
        {action.href !== null && (
          <ChevronRight aria-hidden="true" className="size-4 text-sy-text-placeholder" />
        )}
      </div>
    </>
  );

  if (!interactive) {
    return (
      <div
        aria-label={ariaLabel}
        className="relative flex items-center gap-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm"
      >
        {content}
      </div>
    );
  }

  return (
    <button
      aria-label={ariaLabel}
      className="relative flex w-full items-center gap-3 rounded-sy-lg bg-sy-bg-card p-4 text-left shadow-sy-sm transition-colors hover:bg-sy-bg focus-visible:ring-2 focus-visible:ring-sy-primary focus-visible:outline-none"
      onClick={() => {
        onClick(notification);
      }}
      type="button"
    >
      {content}
    </button>
  );
}
