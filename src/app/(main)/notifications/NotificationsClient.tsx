'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { filterByTab, getNotificationHref } from '@/content/mock/notifications';
import type { Notification, NotificationTab } from '@/content/mock/notifications';
import { useNotifications } from '../_notifications/NotificationsContext';
// TODO: 等真实登录态接入后再启用 import { getSession } from '@/libs/auth/session';
import { NotificationsHeader } from './_components/NotificationsHeader';
import { NotificationsList } from './_components/NotificationsList';
import type { NotificationsStatus } from './_components/NotificationsList';
import { NotificationsTabs } from './_components/NotificationsTabs';

type Props = {
  initialTab: NotificationTab;
};

export function NotificationsClient({ initialTab }: Props) {
  const router = useRouter();
  const { items, markAsRead, reset } = useNotifications();
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>(initialTab);
  const [status, setStatus] = useState<NotificationsStatus>('loading');
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auth gate: client-side only.
  // TODO: 等真实登录态接入后再启用；当前 mock 数据下游客也允许进入。
  useEffect(() => {
    // if (getSession() === null) {
    //   router.replace('/login?redirect=/notifications');
    //   return;
    // }
    setIsAuthChecked(true);
  }, [router]);

  // Simulate initial load after auth check
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (isAuthChecked) {
      timer = setTimeout(() => {
        setStatus(items.length > 0 ? 'normal' : 'empty');
      }, 600);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [isAuthChecked, items.length]);

  useEffect(
    () => () => {
      if (retryTimerRef.current !== null) {
        clearTimeout(retryTimerRef.current);
      }
    },
    [],
  );

  function handleTabChange(next: NotificationTab) {
    setActiveTab(next);
    router.replace(`/notifications?tab=${next}`);
  }

  function handleCardClick(notification: Notification) {
    const href = getNotificationHref(notification.type, notification.related_id);
    if (href === null) {
      return;
    }
    markAsRead(notification.id);
    router.push(href);
  }

  function handleRetry() {
    setStatus('loading');
    reset();
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
    }
    retryTimerRef.current = setTimeout(() => {
      setStatus('normal');
      retryTimerRef.current = null;
    }, 600);
  }

  const filteredItems = filterByTab(items, activeTab);
  const isGlobalEmpty = status === 'normal' && items.length === 0;
  const isTabEmpty = status === 'normal' && items.length > 0 && filteredItems.length === 0;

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
