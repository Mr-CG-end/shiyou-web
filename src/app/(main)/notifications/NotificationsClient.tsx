'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getNotificationHref } from '@/content/mock/notifications';
import type { Notification, NotificationTab } from '@/content/mock/notifications';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from '@/libs/api/notifications';
import { restoreSession } from '@/libs/auth/session';
import { useNotifications } from '../_notifications/NotificationsContext';
import { NotificationsHeader } from './_components/NotificationsHeader';
import { NotificationsList } from './_components/NotificationsList';
import type { NotificationsStatus } from './_components/NotificationsList';
import { NotificationsTabs } from './_components/NotificationsTabs';
import { resolveNotificationsLoadResult } from './notifications-load-state';

type Props = {
  initialTab: NotificationTab;
};

export function NotificationsClient({ initialTab }: Props) {
  const router = useRouter();
  const { items, markAsRead, setItems, setUnreadCount } = useNotifications();
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>(initialTab);
  const [status, setStatus] = useState<NotificationsStatus>('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      const session = await restoreSession();
      if (!active) {
        return;
      }
      if (session === null) {
        router.replace('/login?redirect=/notifications');
        return;
      }
      setIsAuthChecked(true);
    }

    void checkAuth();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      setStatus('loading');
      const unreadResult = await getUnreadNotificationCount();
      if (!active) {
        return;
      }
      if (unreadResult.ok) {
        setUnreadCount(unreadResult.data);
      }

      const listResult = await getNotifications({ page: 1, pageSize: 10, tab: activeTab });
      if (!active) {
        return;
      }
      const loadResult = resolveNotificationsLoadResult({
        listResult,
        tab: activeTab,
        unreadResult,
      });
      if (!loadResult.ok) {
        setStatus('error');
        return;
      }
      if (loadResult.unreadCount !== null) {
        setUnreadCount(loadResult.unreadCount);
      }
      setItems(loadResult.list.items);
      setStatus('normal');
    }

    if (isAuthChecked) {
      void loadNotifications();
    }
    return () => {
      active = false;
    };
  }, [activeTab, isAuthChecked, retryKey, setItems, setUnreadCount]);

  function handleTabChange(next: NotificationTab) {
    setActiveTab(next);
    router.replace(`/notifications?tab=${next}`);
  }

  async function writeReadStatus(notification: Notification) {
    const result = await markNotificationAsRead(notification.id);
    if (!result.ok) {
      setItems((currentItems) =>
        currentItems.map((item) =>
          item.id === notification.id ? { ...item, read_status: notification.read_status } : item,
        ),
      );
      if (!notification.read_status) {
        setUnreadCount((prev) => prev + 1);
      }
    }
  }

  function handleCardClick(notification: Notification) {
    const href = getNotificationHref(notification.type, notification.related_id);
    if (href === null) {
      return;
    }
    markAsRead(notification.id);
    void writeReadStatus(notification);
    router.push(href);
  }

  function handleRetry() {
    setStatus('loading');
    setRetryKey((current) => current + 1);
  }

  const filteredItems = [...items];
  const isGlobalEmpty = status === 'normal' && activeTab === 'all' && filteredItems.length === 0;
  const isTabEmpty = status === 'normal' && activeTab !== 'all' && filteredItems.length === 0;

  return (
    <>
      <NotificationsHeader />
      <NotificationsTabs activeTab={activeTab} onTabChange={handleTabChange} />
      <NotificationsList
        isGlobalEmpty={isGlobalEmpty}
        isTabEmpty={isTabEmpty}
        items={filteredItems}
        onCardClick={handleCardClick}
        onRetry={handleRetry}
        status={status}
      />
    </>
  );
}
