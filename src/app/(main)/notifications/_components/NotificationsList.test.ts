import { createElement, createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Notification } from '@/content/mock/notifications';
import type { NotificationsPagination } from '@/libs/api/notifications';
import { NotificationsList } from './NotificationsList';

const notification: Notification = {
  id: '4',
  type: 'account_status',
  sub_type: '',
  title: '账号安全提醒',
  content: '检测到你的账号在新设备登录，请注意账号安全。',
  related_type: 0,
  related_id: '0',
  read_status: false,
  created_at: '2026-05-25T07:54:31+08:00',
  time_display: '2026-05-25',
};

const pagination: NotificationsPagination = {
  page: 1,
  pageSize: 10,
  total: 11,
  totalPage: 2,
  hasMore: true,
};

describe('NotificationsList', () => {
  it('renders a load-more sentinel when notifications have another page', () => {
    const html = renderToStaticMarkup(
      createElement(NotificationsList, {
        hasPaginationError: false,
        isGlobalEmpty: false,
        isLoadingMore: false,
        isTabEmpty: false,
        items: [notification],
        onCardClick: vi.fn(),
        onLoadMoreRetry: vi.fn(),
        onRetry: vi.fn(),
        pagination,
        sentinelRef: createRef<HTMLDivElement>(),
        status: 'normal',
      }),
    );

    expect(html).toContain('aria-label="加载更多通知"');
    expect(html).toContain('data-testid="notifications-pagination-sentinel"');
  });

  it('renders navigation arrows only for notifications with a valid destination', () => {
    const html = renderToStaticMarkup(
      createElement(NotificationsList, {
        hasPaginationError: false,
        isGlobalEmpty: false,
        isLoadingMore: false,
        isTabEmpty: false,
        items: [
          {
            ...notification,
            id: '1',
            related_id: '3',
            related_type: 1,
            sub_type: 'review_audit',
            title: '评价审核通过',
            type: 'review_audit',
          },
          {
            ...notification,
            id: '2',
            related_id: '6',
            sub_type: 'review_audit',
            title: '评价审核被拒绝',
            type: 'review_audit',
          },
        ],
        onCardClick: vi.fn(),
        onLoadMoreRetry: vi.fn(),
        onRetry: vi.fn(),
        pagination: { ...pagination, hasMore: false },
        sentinelRef: createRef<HTMLDivElement>(),
        status: 'normal',
      }),
    );

    expect(html.match(/lucide-chevron-right/g)).toHaveLength(1);
    expect(html).toContain('aria-label="进入「评价审核通过」详情"');
    expect(html).toContain('aria-label="将「评价审核被拒绝」标记为已读"');
  });

  it('renders a read result-only notification as a non-interactive card', () => {
    const html = renderToStaticMarkup(
      createElement(NotificationsList, {
        hasPaginationError: false,
        isGlobalEmpty: false,
        isLoadingMore: false,
        isTabEmpty: false,
        items: [
          {
            ...notification,
            read_status: true,
            related_id: '6',
            sub_type: 'review_audit',
            title: '评价审核被拒绝',
            type: 'review_audit',
          },
        ],
        onCardClick: vi.fn(),
        onLoadMoreRetry: vi.fn(),
        onRetry: vi.fn(),
        pagination: { ...pagination, hasMore: false },
        sentinelRef: createRef<HTMLDivElement>(),
        status: 'normal',
      }),
    );

    expect(html).not.toContain('<button');
    expect(html).not.toContain('lucide-chevron-right');
  });
});
