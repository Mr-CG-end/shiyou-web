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
  sub_type?: string;
  title: string;
  content: string;
  related_type?: number;
  related_id: string;
  read_status: boolean;
  created_at: string;
  time_display: string;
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

// ---------------------------------------------------------------------------
// Pure helpers (no DOM, safe in RSC)
// ---------------------------------------------------------------------------

/**
 * Route target for a notification.
 * @param notification - Full notification metadata used to decide whether its target is reliable.
 * @returns The href string, or null for non-clickable types.
 */
export function getNotificationHref(notification: Notification): string | null {
  const { content, related_id: relatedId, related_type: relatedType, title, type } = notification;
  const text = `${title} ${content}`;
  const hasValidRelatedId = /^\d+$/.test(relatedId) && Number(relatedId) > 0;
  const isNegativeResult = /(拒绝|驳回|未通过|下架|失败)/.test(text);

  switch (type) {
    case 'review_audit':
    case 'voucher_audit': {
      if (!hasValidRelatedId || isNegativeResult) {
        return null;
      }
      return /(审核通过|已通过|验证通过)/.test(text) ? `/review/${relatedId}` : null;
    }
    case 'interaction_reply': {
      return hasValidRelatedId && (relatedType === 1 || relatedType === 2)
        ? `/review/${relatedId}`
        : null;
    }
    case 'shop_status': {
      if (!hasValidRelatedId || /(合并|拒绝|驳回)/.test(text)) {
        return null;
      }
      if (text.includes('补充')) {
        return `/store/${relatedId}/supplement`;
      }
      return /(审核通过|已通过|正式上线)/.test(text) ? `/store/${relatedId}` : null;
    }
    case 'account_status': {
      return /(账号安全|新设备|异地登录|修改密码|手机号|邮箱)/.test(text)
        ? '/profile/settings'
        : null;
    }
    case 'report_result': {
      return null;
    }
    default: {
      return null;
    }
  }
}

export function resolveNotificationClickAction(notification: Notification): {
  href: string | null;
  shouldMarkAsRead: boolean;
} {
  return {
    href: getNotificationHref(notification),
    shouldMarkAsRead: !notification.read_status,
  };
}

/**
 * Return a new array with the target notification marked as read.
 * Idempotent: calling with an already-read id returns an equivalent array.
 * Does NOT mutate the input.
 * @param items - The current notification list.
 * @param id - The notification id to mark as read.
 * @returns A new array with the target item's read_status set to true.
 */
export function markAsRead(items: readonly Notification[], id: string): Notification[] {
  return items.map((n) => (n.id === id && !n.read_status ? { ...n, read_status: true } : n));
}

/**
 * Badge visual text for the bottom nav.
 * @param count - The unread notification count.
 * @returns null when count <= 0 (don't render), the number as string for 1-99, or '...' for >99.
 */
export function formatBadgeDisplay(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  if (count > 99) {
    return '...';
  }
  return String(count);
}

/**
 * Normalize the `?tab=` URL search param to a valid NotificationTab.
 * Arrays take the first valid value; invalid/missing defaults to 'all'.
 * @param value - The raw search param value.
 * @returns A valid NotificationTab.
 */
export function normalizeTabParam(value: string | string[] | undefined): NotificationTab {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'system' || raw === 'interaction') {
    return raw;
  }
  return 'all';
}
