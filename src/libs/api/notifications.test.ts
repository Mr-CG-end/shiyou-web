import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackendJson, putBackendJson } from './client';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markNotificationsAsRead,
  resolveNotificationUnreadCount,
} from './notifications';

vi.mock('./client', () => ({
  getBackendJson: vi.fn(),
  putBackendJson: vi.fn(),
}));

const getBackendJsonMock = vi.mocked(getBackendJson);
const putBackendJsonMock = vi.mocked(putBackendJson);

beforeEach(() => {
  getBackendJsonMock.mockReset();
  putBackendJsonMock.mockReset();
});

describe('notifications API adapter', () => {
  it('maps backend notification list items into frontend notification cards', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 8,
              receiver_id: 3,
              sender_id: 2,
              type: 1,
              sub_type: '',
              title: '收到新点赞',
              content: '你的评价收到了一个新的赞',
              related_type: 1,
              related_id: 1,
              is_read: false,
              created_at: '2026-05-29T06:43:19+08:00',
            },
            {
              id: 9,
              receiver_id: 3,
              sender_id: 0,
              type: 2,
              sub_type: '',
              title: '版本更新',
              content: '食友更新了体验细节',
              related_type: 0,
              related_id: 0,
              is_read: true,
              created_at: '2026-05-28T12:00:00+08:00',
            },
          ],
          total: 23,
          page: 1,
          size: 10,
          total_page: 3,
        },
      },
    });

    await expect(getNotifications({ page: 1, pageSize: 10, tab: 'interaction' })).resolves.toEqual({
      ok: true,
      data: {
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
          {
            id: '9',
            type: 'account_status',
            title: '版本更新',
            content: '食友更新了体验细节',
            related_id: '0',
            read_status: true,
            created_at: '2026-05-28T12:00:00+08:00',
            time_display: '2026-05-28',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 10,
          total: 23,
          totalPage: 3,
          hasMore: true,
        },
      },
    });
    expect(getBackendJsonMock).toHaveBeenCalledWith('/api/v1/notifications?page=1&size=10&type=1');
  });

  it('accepts nullable backend metadata fields that are not rendered by the frontend', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 10,
              receiver_id: 3,
              sender_id: null,
              type: 2,
              sub_type: null,
              title: '系统通知',
              content: '你的账号状态已更新',
              related_type: 0,
              related_id: null,
              is_read: false,
              created_at: '2026-05-29T06:43:19+08:00',
            },
          ],
          total: 1,
          page: 1,
          size: 10,
          total_page: 1,
        },
      },
    });

    await expect(getNotifications({ page: 1, pageSize: 10, tab: 'all' })).resolves.toEqual({
      ok: true,
      data: {
        items: [
          {
            id: '10',
            type: 'account_status',
            title: '系统通知',
            content: '你的账号状态已更新',
            related_id: '0',
            read_status: false,
            created_at: '2026-05-29T06:43:19+08:00',
            time_display: '2026-05-29',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 10,
          total: 1,
          totalPage: 1,
          hasMore: false,
        },
      },
    });
  });

  it('accepts notification items without optional sub_type from the backend', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 4,
              receiver_id: 9,
              sender_id: 0,
              type: 2,
              title: '账号安全提醒',
              content: '检测到你的账号在新设备登录，请注意账号安全。',
              related_type: 0,
              related_id: 0,
              is_read: false,
              created_at: '2026-05-25T07:54:31+08:00',
            },
          ],
          total: 1,
          page: 1,
          size: 10,
          total_page: 1,
        },
      },
    });

    await expect(getNotifications({ page: 1, pageSize: 10, tab: 'all' })).resolves.toEqual({
      ok: true,
      data: {
        items: [
          {
            id: '4',
            type: 'account_status',
            title: '账号安全提醒',
            content: '检测到你的账号在新设备登录，请注意账号安全。',
            related_id: '0',
            read_status: false,
            created_at: '2026-05-25T07:54:31+08:00',
            time_display: '2026-05-25',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 10,
          total: 1,
          totalPage: 1,
          hasMore: false,
        },
      },
    });
  });

  it('loads unread notification count from the backend count endpoint', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: 12 },
    });

    await expect(getUnreadNotificationCount()).resolves.toEqual({ ok: true, data: 12 });
    expect(getBackendJsonMock).toHaveBeenCalledWith('/api/v1/notifications/unread');
  });

  it('accepts unread count object payloads used by realtime messages', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: { un_read_count: 7 } },
    });

    await expect(getUnreadNotificationCount()).resolves.toEqual({ ok: true, data: 7 });
  });

  it('hides stale unread badges when the all-notification list is empty', () => {
    expect(
      resolveNotificationUnreadCount({
        list: {
          items: [],
          pagination: { page: 1, pageSize: 10, total: 0, totalPage: 0, hasMore: false },
        },
        tab: 'all',
        unreadCount: 1,
      }),
    ).toBe(0);

    expect(
      resolveNotificationUnreadCount({
        list: {
          items: [],
          pagination: { page: 1, pageSize: 10, total: 3, totalPage: 1, hasMore: false },
        },
        tab: 'interaction',
        unreadCount: 1,
      }),
    ).toBe(1);
  });

  it('keeps the badge count as the all-notification unread count even on a filtered tab', () => {
    expect(
      resolveNotificationUnreadCount({
        list: {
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
            {
              id: '9',
              type: 'interaction_reply',
              title: '收到新评论',
              content: '你的评价收到了一条新评论',
              related_id: '1',
              read_status: false,
              created_at: '2026-05-29T06:43:19+08:00',
              time_display: '2026-05-29',
            },
          ],
          pagination: { page: 1, pageSize: 10, total: 7, totalPage: 1, hasMore: false },
        },
        tab: 'interaction',
        unreadCount: 1,
      }),
    ).toBe(1);
  });

  it('writes read state through single and batch PUT endpoints', async () => {
    putBackendJsonMock.mockResolvedValue({
      ok: true,
      data: { code: 200, message: '成功', data: 0 },
    });

    await expect(markNotificationAsRead('8')).resolves.toEqual({ ok: true, data: null });
    await expect(markNotificationsAsRead(['8', '9'])).resolves.toEqual({ ok: true, data: null });

    expect(putBackendJsonMock).toHaveBeenNthCalledWith(1, '/api/v1/notifications/8', {
      is_read: true,
    });
    expect(putBackendJsonMock).toHaveBeenNthCalledWith(2, '/api/v1/notifications/batch', {
      ids: [8, 9],
      is_read: true,
    });
  });

  it('returns a normalized error when the backend list shape is invalid', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: { list: 'bad' } },
    });

    const result = await getNotifications({ page: 1, pageSize: 10, tab: 'all' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});
