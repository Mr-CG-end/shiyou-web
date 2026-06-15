import type { Notification, NotificationTab, NotificationType } from '@/content/mock/notifications';
import type { AuthApiResult, AuthError } from '@/types/auth';
import { getBackendJson, putBackendJson } from './client';

const NOTIFICATIONS_ENDPOINT = '/api/v1/notifications';
const NOTIFICATIONS_DEFAULT_PAGE = 1;
const NOTIFICATIONS_DEFAULT_PAGE_SIZE = 10;
const NOTIFICATIONS_MAX_PAGE_SIZE = 20;

type BackendNotificationListData = {
  list?: unknown;
  total?: unknown;
  page?: unknown;
  size?: unknown;
  total_page?: unknown;
};

type BackendUnreadCountData =
  | number
  | {
      count?: unknown;
      un_read_count?: unknown;
      unread_count?: unknown;
    };

type BackendNotificationListPayload = {
  list: BackendNotificationItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
};

type BackendNotificationItem = {
  id: number;
  receiver_id: number | null;
  sender_id: number | null;
  type: number;
  sub_type?: string | null;
  title: string;
  content: string;
  related_type: number;
  related_id: number | null;
  is_read: boolean;
  created_at: string;
};

export type NotificationsQuery = {
  page?: number;
  pageSize?: number;
  tab?: NotificationTab;
};

export type NotificationsPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPage: number;
  hasMore: boolean;
};

export type NotificationsListResponse = {
  items: Notification[];
  pagination: NotificationsPagination;
};

export function resolveNotificationUnreadCount(params: {
  list: NotificationsListResponse;
  tab: NotificationTab;
  unreadCount: number;
}): number {
  if (params.tab === 'all' && params.list.pagination.total === 0) {
    return 0;
  }
  return params.unreadCount;
}

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeUnreadCount(value: BackendUnreadCountData | null): number | null {
  if (isFiniteNumber(value)) {
    return Math.max(0, Math.trunc(value));
  }
  if (!isRecord(value)) {
    return null;
  }

  const count = value.un_read_count ?? value.unread_count ?? value.count;
  return isFiniteNumber(count) ? Math.max(0, Math.trunc(count)) : null;
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || typeof value === 'number';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isBackendNotificationItem(value: unknown): value is BackendNotificationItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    isNullableNumber(value.receiver_id) &&
    isNullableNumber(value.sender_id) &&
    typeof value.type === 'number' &&
    (value.sub_type === undefined || isNullableString(value.sub_type)) &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    typeof value.related_type === 'number' &&
    isNullableNumber(value.related_id) &&
    typeof value.is_read === 'boolean' &&
    typeof value.created_at === 'string'
  );
}

function isBackendNotificationListData(value: unknown): value is BackendNotificationListPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.list) &&
    value.list.every(isBackendNotificationItem) &&
    typeof value.total === 'number' &&
    typeof value.page === 'number' &&
    typeof value.size === 'number' &&
    typeof value.total_page === 'number'
  );
}

function normalizePage(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : NOTIFICATIONS_DEFAULT_PAGE;
}

function normalizePageSize(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= NOTIFICATIONS_MAX_PAGE_SIZE
    ? value
    : NOTIFICATIONS_DEFAULT_PAGE_SIZE;
}

function buildNotificationsEndpoint(query: NotificationsQuery): string {
  const params = new URLSearchParams({
    page: String(normalizePage(query.page)),
    size: String(normalizePageSize(query.pageSize)),
  });

  if (query.tab === 'interaction') {
    params.set('type', '1');
  }
  if (query.tab === 'system') {
    params.set('type', '2');
  }

  return `${NOTIFICATIONS_ENDPOINT}?${params.toString()}`;
}

function mapBackendType(item: BackendNotificationItem): NotificationType {
  const subType = item.sub_type?.trim();
  if (subType === 'review_audit') {
    return 'review_audit';
  }
  if (subType === 'voucher_audit') {
    return 'voucher_audit';
  }
  if (subType === 'shop_status') {
    return 'shop_status';
  }
  if (subType === 'report_result') {
    return 'report_result';
  }
  if (
    subType === 'interaction_like' ||
    subType === 'interaction_comment' ||
    subType === 'interaction_reply'
  ) {
    return 'interaction_reply';
  }
  if (subType === 'account_status') {
    return 'account_status';
  }

  if (item.type === 1) {
    return 'interaction_reply';
  }
  if (item.type === 2) {
    if (item.related_type === 1) {
      return 'review_audit';
    }
    if (item.related_type === 2) {
      return 'voucher_audit';
    }
    if (item.related_type === 3) {
      return 'shop_status';
    }
    if (item.related_type === 4) {
      return 'report_result';
    }
  }
  return 'account_status';
}

function formatNotificationTime(value: string): string {
  const datePart = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  return datePart ?? value;
}

function formatRelatedId(value: number | null): string {
  return value === null ? '0' : String(value);
}

function mapBackendItem(item: BackendNotificationItem): Notification {
  return {
    id: String(item.id),
    type: mapBackendType(item),
    sub_type: item.sub_type?.trim() ?? '',
    title: item.title,
    content: item.content,
    related_type: item.related_type,
    related_id: formatRelatedId(item.related_id),
    read_status: item.is_read,
    created_at: item.created_at,
    time_display: formatNotificationTime(item.created_at),
  };
}

function mapBackendList(data: BackendNotificationListPayload): NotificationsListResponse {
  return {
    items: data.list.map(mapBackendItem),
    pagination: {
      page: data.page,
      pageSize: data.size,
      total: data.total,
      totalPage: data.total_page,
      hasMore: data.page < data.total_page,
    },
  };
}

export async function getNotifications(
  query: NotificationsQuery = {},
): Promise<AuthApiResult<NotificationsListResponse>> {
  const result = await getBackendJson<BackendNotificationListData>(
    buildNotificationsEndpoint(query),
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendNotificationListData(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: mapBackendList(result.data.data) };
}

export async function getUnreadNotificationCount(): Promise<AuthApiResult<number>> {
  const result = await getBackendJson<BackendUnreadCountData>('/api/v1/notifications/unread');

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  const unreadCount = normalizeUnreadCount(result.data.data);
  if (unreadCount === null) {
    return makeUnknownError();
  }
  return { ok: true, data: unreadCount };
}

export async function markNotificationAsRead(id: string): Promise<AuthApiResult<null>> {
  const result = await putBackendJson<number>(
    `${NOTIFICATIONS_ENDPOINT}/${encodeURIComponent(id)}`,
    {
      is_read: true,
    },
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: null };
}

export async function markNotificationsAsRead(
  ids: readonly string[],
): Promise<AuthApiResult<null>> {
  const numericIds = ids.map(Number).filter(Number.isInteger);
  const result = await putBackendJson<number>('/api/v1/notifications/batch', {
    ids: numericIds,
    is_read: true,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: null };
}
