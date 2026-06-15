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

// ---------------------------------------------------------------------------
// Mappings (exhaustive Record ensures TS fires on new type additions)
// ---------------------------------------------------------------------------

// 审核类通知（voucher_audit / review_audit / shop_status）与系统类合并到「系统」Tab，
// 与后端 type 分类（1-互动 / 2-系统含审核）对齐。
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
        return `/store/${relatedId}?sheet=supplement`;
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

/**
 * Whether the notification card has a route target.
 * @param notification - Full notification metadata used to resolve the target.
 * @returns True when clicking the card should navigate.
 */
export function isClickableType(notification: Notification): boolean {
  return getNotificationHref(notification) !== null;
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
 * Filter notifications by tab. 'all' returns the full list.
 * @param items - The notification list to filter.
 * @param tab - The active tab.
 * @returns Filtered notification array.
 */
export function filterByTab(items: readonly Notification[], tab: NotificationTab): Notification[] {
  if (tab === 'all') {
    return [...items];
  }
  return items.filter((n) => TYPE_TAB[n.type] === tab);
}

/**
 * Count of unread notifications.
 * @param items - The notification list.
 * @returns Number of items with read_status === false.
 */
export function getUnreadCount(items: readonly Notification[]): number {
  return items.filter((n) => !n.read_status).length;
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

// ---------------------------------------------------------------------------
// Mock data (12-16 entries, distributed across 4 tabs, ≥4 unread)
// ---------------------------------------------------------------------------

export const MOCK_NOTIFICATIONS: readonly Notification[] = [
  // --- 审核 (audit) tab: voucher_audit / review_audit / shop_status ---
  {
    id: 'noti-001',
    type: 'voucher_audit',
    title: '消费凭证审核通过',
    content: '你在"热涛食堂二楼"的评价已获得已验证标识。',
    related_id: 'review-retao-001',
    read_status: false,
    created_at: '2026-05-19T10:00:00Z',
    time_display: '2 分钟前',
  },
  {
    id: 'noti-002',
    type: 'voucher_audit',
    title: '消费凭证审核未通过',
    content: '你在"熊猫炸鸡"的消费凭证因图片模糊未通过审核，可重新上传。',
    related_id: 'review-panda-002',
    read_status: false,
    created_at: '2026-05-19T09:30:00Z',
    time_display: '32 分钟前',
  },
  {
    id: 'noti-003',
    type: 'review_audit',
    title: '评价已被下架',
    content: '你对"沪上阿姨(大学城店)"的评价因违反社区规范已被下架。',
    related_id: 'review-hushang-003',
    read_status: true,
    created_at: '2026-05-18T14:00:00Z',
    time_display: '昨天',
  },
  {
    id: 'noti-004',
    type: 'shop_status',
    title: '待确认店铺已通过',
    content: '你提交的"深夜食堂烧烤"已通过审核，现已可被搜索。',
    related_id: 'store-midnight-004',
    read_status: true,
    created_at: '2026-05-18T10:00:00Z',
    time_display: '昨天',
  },
  {
    id: 'noti-005',
    type: 'shop_status',
    title: '待确认店铺需补充信息',
    content: '你提交的"校门口麻辣烫"需要补充营业执照照片，请在 7 天内完成。',
    related_id: 'store-malatang-005',
    read_status: false,
    created_at: '2026-05-17T16:00:00Z',
    time_display: '前天',
  },
  // --- 系统 (system) tab: report_result / account_status ---
  {
    id: 'noti-006',
    type: 'report_result',
    title: '举报处理结果',
    content: '你提交的举报已处理，感谢你的反馈。',
    related_id: 'report-006',
    read_status: false,
    created_at: '2026-05-18T12:00:00Z',
    time_display: '昨天',
  },
  {
    id: 'noti-007',
    type: 'report_result',
    title: '举报处理结果',
    content: '经核实，被举报内容未违反社区规范，暂不做处理。',
    related_id: 'report-007',
    read_status: true,
    created_at: '2026-05-16T09:00:00Z',
    time_display: '5 月 16 日',
  },
  {
    id: 'noti-009',
    type: 'account_status',
    title: '账号安全提醒',
    content: '你的账号在新设备上登录，如非本人操作请及时修改密码。',
    related_id: 'account-009',
    read_status: false,
    created_at: '2026-05-19T08:00:00Z',
    time_display: '4 小时前',
  },
  // --- 互动 (interaction) tab: interaction_reply ---
  {
    id: 'noti-010',
    type: 'interaction_reply',
    title: '你的评价收到新回复',
    content: '一只饭团子回复了你：这个番茄肥牛饭真的好吃！',
    related_id: 'review-retao-001',
    read_status: false,
    created_at: '2026-05-19T09:42:00Z',
    time_display: '18 分钟前',
  },
  {
    id: 'noti-011',
    type: 'interaction_reply',
    title: '你的评价收到新回复',
    content: '小熊软糖回复了你：下次试试加辣版，更过瘾！',
    related_id: 'review-panda-002',
    read_status: true,
    created_at: '2026-05-18T20:00:00Z',
    time_display: '昨天',
  },
  {
    id: 'noti-012',
    type: 'interaction_reply',
    title: '你的评价收到新回复',
    content: '饭饭不犯困回复了你：芝士奶盖确实好喝，推荐加珍珠。',
    related_id: 'review-hushang-003',
    read_status: false,
    created_at: '2026-05-19T07:30:00Z',
    time_display: '5 小时前',
  },
  {
    id: 'noti-013',
    type: 'interaction_reply',
    title: '你的评价收到新回复',
    content: '校园美食家回复了你：这家的酸辣粉也不错，下次可以试试。',
    related_id: 'review-malatang-013',
    read_status: true,
    created_at: '2026-05-17T11:00:00Z',
    time_display: '前天',
  },
];
