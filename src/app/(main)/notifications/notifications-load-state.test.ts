import { describe, expect, it } from 'vitest';
import type { NotificationsListResponse } from '@/libs/api/notifications';
import {
  resolveNotificationsLoadResult,
  resolveNotificationsReloadStatus,
} from './notifications-load-state';

const list: NotificationsListResponse = {
  items: [
    {
      id: '8',
      type: 'interaction_reply',
      title: '收到新点赞',
      content: '你的评价收到了一个新的赞',
      related_id: '1',
      read_status: false,
      created_at: '2026-05-29T06:43:19+08:00',
      time_display: '2026-05-29',
    },
  ],
  pagination: { page: 1, pageSize: 10, total: 1, totalPage: 1, hasMore: false },
};

describe('notifications load state', () => {
  it('keeps the list load successful when only unread count fails', () => {
    expect(
      resolveNotificationsLoadResult({
        listResult: { ok: true, data: list },
        tab: 'all',
        unreadResult: {
          ok: false,
          error: { code: 'network_error', message: '未读数加载失败' },
        },
      }),
    ).toEqual({ ok: true, list, unreadCount: null });
  });

  it('blocks the page when the notification list fails', () => {
    expect(
      resolveNotificationsLoadResult({
        listResult: {
          ok: false,
          error: { code: 'network_error', message: '列表加载失败' },
        },
        tab: 'all',
        unreadResult: { ok: true, data: 1 },
      }),
    ).toEqual({ ok: false });
  });

  it('keeps an already empty list visible while the next request reloads', () => {
    expect(
      resolveNotificationsReloadStatus({
        currentItemsCount: 0,
        currentStatus: 'normal',
      }),
    ).toBe('normal');
  });

  it('keeps cached content visible while the next request reloads', () => {
    expect(
      resolveNotificationsReloadStatus({
        currentItemsCount: 1,
        currentStatus: 'normal',
      }),
    ).toBe('normal');
    expect(
      resolveNotificationsReloadStatus({
        currentItemsCount: 1,
        currentStatus: 'error',
      }),
    ).toBe('normal');
  });

  it('uses a blocking loading state without content to preserve', () => {
    expect(
      resolveNotificationsReloadStatus({
        currentItemsCount: 0,
        currentStatus: 'error',
      }),
    ).toBe('loading');
  });
});
