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

type BackendNotificationListPayload = {
  list: BackendNotificationItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
};

type BackendNotificationItem = {
  id: number;
  receiver_id: number;
  sender_id: number;
  type: number;
  sub_type: string;
  title: string;
  content: string;
  related_type: number;
  related_id: number;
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

function isBackendNotificationItem(value: unknown): value is BackendNotificationItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    typeof value.receiver_id === 'number' &&
    typeof value.sender_id === 'number' &&
    typeof value.type === 'number' &&
    typeof value.sub_type === 'string' &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    typeof value.related_type === 'number' &&
    typeof value.related_id === 'number' &&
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
  if (item.type === 1) {
    return 'interaction_reply';
  }
  if (item.type === 2 && item.related_type === 1) {
    return 'review_audit';
  }
  return 'account_status';
}

function formatNotificationTime(value: string): string {
  const datePart = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  return datePart ?? value;
}

function mapBackendItem(item: BackendNotificationItem): Notification {
  return {
    id: String(item.id),
    type: mapBackendType(item),
    title: item.title,
    content: item.content,
    related_id: String(item.related_id),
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
  const result = await getBackendJson<number>('/api/v1/notifications/unread');

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isFiniteNumber(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: result.data.data };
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
