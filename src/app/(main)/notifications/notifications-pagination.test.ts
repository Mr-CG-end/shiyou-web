import { describe, expect, it } from 'vitest';
import type { Notification } from '@/content/mock/notifications';
import type { NotificationsPagination } from '@/libs/api/notifications';
import {
  NOTIFICATIONS_PAGE_SIZE,
  appendNotificationPage,
  canAutoLoadNotificationsMore,
  getNextNotificationsPage,
} from './notifications-pagination';

const pagination: NotificationsPagination = {
  page: 1,
  pageSize: NOTIFICATIONS_PAGE_SIZE,
  total: 11,
  totalPage: 2,
  hasMore: true,
};

const notification: Notification = {
  id: '4',
  type: 'account_status',
  title: '账号安全提醒',
  content: '检测到你的账号在新设备登录，请注意账号安全。',
  related_id: '0',
  read_status: false,
  created_at: '2026-05-25T07:54:31+08:00',
  time_display: '2026-05-25',
};

describe('notifications pagination helpers', () => {
  it('appends the next page without mutating existing notifications', () => {
    const current = [notification];
    const next = [{ ...notification, id: '5' }];

    const merged = appendNotificationPage(current, next);

    expect(merged).toEqual([notification, { ...notification, id: '5' }]);
    expect(merged).not.toBe(current);
    expect(current).toEqual([notification]);
  });

  it('returns the next one-based page number', () => {
    expect(getNextNotificationsPage(pagination)).toBe(2);
  });

  it('only auto-loads more from a normal idle list with more pages', () => {
    expect(
      canAutoLoadNotificationsMore({
        hasPaginationError: false,
        hasUserScrolled: true,
        isLoadingMore: false,
        pagination,
        status: 'normal',
      }),
    ).toBe(true);
    expect(
      canAutoLoadNotificationsMore({
        hasPaginationError: true,
        hasUserScrolled: true,
        isLoadingMore: false,
        pagination,
        status: 'normal',
      }),
    ).toBe(false);
    expect(
      canAutoLoadNotificationsMore({
        hasPaginationError: false,
        hasUserScrolled: true,
        isLoadingMore: true,
        pagination,
        status: 'normal',
      }),
    ).toBe(false);
    expect(
      canAutoLoadNotificationsMore({
        hasPaginationError: false,
        hasUserScrolled: true,
        isLoadingMore: false,
        pagination,
        status: 'loading',
      }),
    ).toBe(false);
    expect(
      canAutoLoadNotificationsMore({
        hasPaginationError: false,
        hasUserScrolled: false,
        isLoadingMore: false,
        pagination,
        status: 'normal',
      }),
    ).toBe(false);
  });
});
