import { describe, expect, it } from 'vitest';
import type { Notification } from './notifications';
import { getNotificationHref, resolveNotificationClickAction } from './notifications';

function makeNotification(
  overrides: Partial<Notification> & Pick<Notification, 'title' | 'type'>,
): Notification {
  return {
    id: '1',
    content: '',
    created_at: '2026-06-15T12:00:00+08:00',
    read_status: false,
    related_id: '1',
    related_type: 0,
    sub_type: '',
    time_display: '2026-06-15',
    ...overrides,
  };
}

describe('notification route helpers', () => {
  it('does not navigate notifications without a related target', () => {
    expect(
      getNotificationHref(
        makeNotification({
          related_id: '0',
          title: '版本更新',
          type: 'account_status',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_id: '0',
          title: '收到新点赞',
          type: 'interaction_reply',
        }),
      ),
    ).toBeNull();
  });

  it('only routes review audit approvals to review details', () => {
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 1,
          sub_type: 'review_audit',
          title: '评价审核通过',
          type: 'review_audit',
        }),
      ),
    ).toBe('/review/1');
    expect(
      getNotificationHref(
        makeNotification({
          content: '内容虚假不实',
          related_type: 0,
          sub_type: 'review_audit',
          title: '评价审核被拒绝',
          type: 'review_audit',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 1,
          title: '评价审核未通过',
          type: 'review_audit',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 1,
          title: '评价已被下架',
          type: 'review_audit',
        }),
      ),
    ).toBeNull();
  });

  it('routes review likes and new comments but not comment replies', () => {
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 1,
          sub_type: 'interaction_like',
          title: '收到点赞',
          type: 'interaction_reply',
        }),
      ),
    ).toBe('/review/1');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 2,
          title: '收到新评论',
          type: 'interaction_reply',
        }),
      ),
    ).toBe('/review/1');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 3,
          title: '收到评论回复',
          type: 'interaction_reply',
        }),
      ),
    ).toBeNull();
  });

  it('only routes actionable shop and account notifications', () => {
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 3,
          sub_type: 'shop_status',
          title: '店铺需补充信息',
          type: 'shop_status',
        }),
      ),
    ).toBe('/store/1?sheet=supplement');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 3,
          sub_type: 'shop_status',
          title: '店铺审核通过',
          type: 'shop_status',
        }),
      ),
    ).toBe('/store/1');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 3,
          sub_type: 'shop_status',
          title: '店铺已合并',
          type: 'shop_status',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 3,
          sub_type: 'shop_status',
          title: '店铺审核被驳回',
          type: 'shop_status',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 0,
          title: '账号安全提醒',
          type: 'account_status',
        }),
      ),
    ).toBe('/profile/settings');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 0,
          title: '版本更新',
          type: 'account_status',
        }),
      ),
    ).toBeNull();
  });

  it('keeps negative voucher results and result-only notices non-navigable', () => {
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 2,
          sub_type: 'voucher_audit',
          title: '消费凭证审核通过',
          type: 'voucher_audit',
        }),
      ),
    ).toBe('/review/1');
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 2,
          sub_type: 'voucher_audit',
          title: '消费凭证审核未通过',
          type: 'voucher_audit',
        }),
      ),
    ).toBeNull();
    expect(
      getNotificationHref(
        makeNotification({
          related_type: 0,
          sub_type: 'report_result',
          title: '举报处理结果',
          type: 'report_result',
        }),
      ),
    ).toBeNull();
  });

  it('marks unread result-only cards as actionable without navigation', () => {
    expect(
      resolveNotificationClickAction(
        makeNotification({
          title: '评价审核被拒绝',
          type: 'review_audit',
        }),
      ),
    ).toEqual({ href: null, shouldMarkAsRead: true });
    expect(
      resolveNotificationClickAction(
        makeNotification({
          read_status: true,
          title: '评价审核被拒绝',
          type: 'review_audit',
        }),
      ),
    ).toEqual({ href: null, shouldMarkAsRead: false });
  });
});
