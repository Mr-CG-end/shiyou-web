export type NotificationType =
  | 'voucher_audit'
  | 'review_audit'
  | 'report_result'
  | 'shop_status'
  | 'account_status'
  | 'interaction_reply';

export type NotificationTab = 'all' | 'system' | 'interaction';

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  related_id: string;
  read_status: boolean;
  created_at: string;
  time_display: string;
};

const TYPE_TAB: Record<NotificationType, Exclude<NotificationTab, 'all'>> = {
  voucher_audit: 'system',
  review_audit: 'system',
  shop_status: 'system',
  report_result: 'system',
  account_status: 'system',
  interaction_reply: 'interaction',
};

export const TYPE_ICON_PATH: Record<NotificationType, string> = {
  voucher_audit: '/assets/illustrations/notifications/icons/notification-icon-voucher-audit.svg',
  review_audit: '/assets/illustrations/notifications/icons/notification-icon-review-audit.svg',
  report_result: '/assets/illustrations/notifications/icons/notification-icon-report-result.svg',
  shop_status: '/assets/illustrations/notifications/icons/notification-icon-shop-status.svg',
  account_status: '/assets/illustrations/notifications/icons/notification-icon-account-status.svg',
  interaction_reply:
    '/assets/illustrations/notifications/icons/notification-icon-interaction-reply.svg',
};

export function isClickableType(type: NotificationType): boolean {
  return type !== 'report_result';
}

export function getNotificationHref(type: NotificationType, relatedId: string): string | null {
  if (relatedId === '0') {
    return null;
  }

  switch (type) {
    case 'voucher_audit':
    case 'review_audit':
    case 'interaction_reply': {
      return `/review/${relatedId}`;
    }
    case 'shop_status': {
      return `/store/${relatedId}`;
    }
    case 'account_status': {
      return '/profile/settings';
    }
    case 'report_result': {
      return null;
    }
    default: {
      return null;
    }
  }
}

export function filterByTab(items: readonly Notification[], tab: NotificationTab): Notification[] {
  if (tab === 'all') {
    return [...items];
  }
  return items.filter((n) => TYPE_TAB[n.type] === tab);
}

export function getUnreadCount(items: readonly Notification[]): number {
  return items.filter((n) => !n.read_status).length;
}

export function markAsRead(items: readonly Notification[], id: string): Notification[] {
  return items.map((n) => (n.id === id && !n.read_status ? { ...n, read_status: true } : n));
}

export function formatBadgeDisplay(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  if (count > 99) {
    return '...';
  }
  return String(count);
}

export function normalizeTabParam(value: string | string[] | undefined): NotificationTab {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'system' || raw === 'interaction') {
    return raw;
  }
  return 'all';
}
