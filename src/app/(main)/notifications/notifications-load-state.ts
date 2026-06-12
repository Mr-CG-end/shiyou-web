import type { NotificationTab } from '@/content/mock/notifications';
import type { NotificationsListResponse } from '@/libs/api/notifications';
import { resolveNotificationUnreadCount } from '@/libs/api/notifications';
import type { AuthApiResult } from '@/types/auth';

type NotificationsLoadResult =
  | {
      ok: true;
      list: NotificationsListResponse;
      unreadCount: number | null;
    }
  | { ok: false };

type NotificationsReloadStatus = 'loading' | 'normal' | 'empty' | 'error';

export function resolveNotificationsReloadStatus(params: {
  currentItemsCount: number;
  currentStatus: NotificationsReloadStatus;
}): 'loading' | 'normal' {
  if (params.currentStatus === 'normal' && params.currentItemsCount === 0) {
    return 'normal';
  }
  return 'loading';
}

export function resolveNotificationsLoadResult(params: {
  listResult: AuthApiResult<NotificationsListResponse>;
  tab: NotificationTab;
  unreadResult: AuthApiResult<number>;
}): NotificationsLoadResult {
  if (!params.listResult.ok) {
    return { ok: false };
  }

  if (!params.unreadResult.ok) {
    return { ok: true, list: params.listResult.data, unreadCount: null };
  }

  return {
    ok: true,
    list: params.listResult.data,
    unreadCount: resolveNotificationUnreadCount({
      list: params.listResult.data,
      tab: params.tab,
      unreadCount: params.unreadResult.data,
    }),
  };
}
