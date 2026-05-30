import { Env } from '@/libs/Env';

const WS_PATH = '/api/v1/ws';

export type NotificationWsEvent =
  | { type: 'unread_count'; count: number }
  | { type: 'ban_alert'; message?: string; reason?: string; until?: string | null }
  | { type: 'account_changed'; message?: string; changeType?: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function buildNotificationsWsUrl(params: {
  token: string;
  apiBaseUrl?: string;
  locationOrigin?: string;
}): string | null {
  const token = params.token.trim();
  if (!token) {
    return null;
  }

  const baseUrl = params.apiBaseUrl ?? Env.NEXT_PUBLIC_API_BASE_URL ?? params.locationOrigin;
  if (!baseUrl) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(WS_PATH, baseUrl);
  } catch {
    return null;
  }

  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('token', token);
  return url.toString();
}

export function parseNotificationWsMessage(raw: string): NotificationWsEvent | null {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(payload) || !isRecord(payload.data)) {
    return null;
  }

  const { data } = payload;
  const unreadCount = data.un_read_count;
  if (typeof unreadCount === 'number' && Number.isFinite(unreadCount)) {
    return { type: 'unread_count', count: Math.max(0, Math.trunc(unreadCount)) };
  }

  if (payload.type === 'ban_alert') {
    return {
      type: 'ban_alert',
      message: readString(data.message),
      reason: readString(data.ban_reason),
      until: data.ban_until === null ? null : readString(data.ban_until),
    };
  }

  if (payload.type === 'account_changed') {
    return {
      type: 'account_changed',
      message: readString(data.message),
      changeType: readString(data.change_type),
    };
  }

  return null;
}
