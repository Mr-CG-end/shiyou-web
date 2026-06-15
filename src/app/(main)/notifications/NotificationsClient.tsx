'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveNotificationClickAction } from '@/content/mock/notifications';
import type { Notification, NotificationTab } from '@/content/mock/notifications';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from '@/libs/api/notifications';
import type { NotificationsPagination } from '@/libs/api/notifications';
import { restoreSession } from '@/libs/auth/session';
import { useNotifications } from '../_notifications/NotificationsContext';
import { NotificationsHeader } from './_components/NotificationsHeader';
import { NotificationsList } from './_components/NotificationsList';
import type { NotificationsStatus } from './_components/NotificationsList';
import { NotificationsTabs } from './_components/NotificationsTabs';
import {
  resolveNotificationsLoadResult,
  resolveNotificationsReloadStatus,
} from './notifications-load-state';
import {
  NOTIFICATIONS_PAGE_SIZE,
  appendNotificationPage,
  canAutoLoadNotificationsMore,
  getNextNotificationsPage,
} from './notifications-pagination';

type Props = {
  initialTab: NotificationTab;
};

const NOTIFICATION_TABS: readonly NotificationTab[] = ['all', 'system', 'interaction'];

function noopCleanup(): void {
  /* no-op cleanup used when pagination listeners are inactive */
}

function updateNotificationCacheReadStatus(
  cache: Record<NotificationTab, readonly Notification[] | null>,
  id: string,
  readStatus: boolean,
): void {
  for (const tab of NOTIFICATION_TABS) {
    const items = cache[tab];
    if (items) {
      cache[tab] = items.map((item) =>
        item.id === id ? { ...item, read_status: readStatus } : item,
      );
    }
  }
}

export function NotificationsClient({ initialTab }: Props) {
  const router = useRouter();
  const { items, markAsRead, setItems, setUnreadCount } = useNotifications();
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>(initialTab);
  const tabCacheRef = useRef<Record<NotificationTab, readonly Notification[] | null>>({
    all: null,
    system: null,
    interaction: null,
  });
  const [status, setStatus] = useState<NotificationsStatus>('loading');
  const [pagination, setPagination] = useState<NotificationsPagination | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasPaginationError, setHasPaginationError] = useState(false);
  const [hasUserScrolledForPagination, setHasUserScrolledForPagination] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const listRequestIdRef = useRef(0);
  const isLoadingMoreRef = useRef(false);
  const itemsCountRef = useRef(items.length);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const statusRef = useRef(status);

  useEffect(() => {
    itemsCountRef.current = items.length;
  }, [items.length]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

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
    const requestId = listRequestIdRef.current + 1;
    listRequestIdRef.current = requestId;

    async function loadNotifications() {
      const nextStatus = resolveNotificationsReloadStatus({
        currentItemsCount: tabCacheRef.current[activeTab]?.length ?? 0,
        currentStatus: statusRef.current,
      });
      statusRef.current = nextStatus;
      setStatus(nextStatus);
      if (tabCacheRef.current[activeTab]) {
        setItems(tabCacheRef.current[activeTab]);
      }
      setPagination(null);
      setIsLoadingMore(false);
      setHasPaginationError(false);
      setHasUserScrolledForPagination(false);
      isLoadingMoreRef.current = false;
      const unreadResult = await getUnreadNotificationCount();
      if (!active || listRequestIdRef.current !== requestId) {
        return;
      }
      if (unreadResult.ok) {
        setUnreadCount(unreadResult.data);
      }

      const listResult = await getNotifications({
        page: 1,
        pageSize: NOTIFICATIONS_PAGE_SIZE,
        tab: activeTab,
      });
      if (!active || listRequestIdRef.current !== requestId) {
        return;
      }
      const loadResult = resolveNotificationsLoadResult({
        listResult,
        tab: activeTab,
        unreadResult,
      });
      if (!loadResult.ok) {
        statusRef.current = 'error';
        setStatus('error');
        return;
      }
      if (loadResult.unreadCount !== null) {
        setUnreadCount(loadResult.unreadCount);
      }
      itemsCountRef.current = loadResult.list.items.length;
      tabCacheRef.current[activeTab] = loadResult.list.items;
      setItems(loadResult.list.items);
      setPagination(loadResult.list.pagination);
      statusRef.current = 'normal';
      setStatus('normal');
    }

    if (isAuthChecked) {
      void loadNotifications();
    }

    function handleReload() {
      tabCacheRef.current[activeTab] = null;
      void loadNotifications();
    }
    window.addEventListener('shiyou-notifications-reload', handleReload);

    return () => {
      active = false;
      window.removeEventListener('shiyou-notifications-reload', handleReload);
    };
  }, [activeTab, isAuthChecked, retryKey, setItems, setUnreadCount]);

  const loadMoreNotifications = useCallback(
    async (force = false) => {
      const currentPagination = pagination;
      if (
        isLoadingMoreRef.current ||
        currentPagination === null ||
        (!force &&
          !canAutoLoadNotificationsMore({
            hasPaginationError,
            hasUserScrolled: hasUserScrolledForPagination,
            isLoadingMore,
            pagination: currentPagination,
            status,
          }))
      ) {
        return;
      }

      const requestId = listRequestIdRef.current;
      const nextPage = getNextNotificationsPage(currentPagination);
      isLoadingMoreRef.current = true;
      setIsLoadingMore(true);
      setHasPaginationError(false);

      const listResult = await getNotifications({
        page: nextPage,
        pageSize: currentPagination.pageSize,
        tab: activeTab,
      });

      isLoadingMoreRef.current = false;
      if (listRequestIdRef.current !== requestId) {
        return;
      }
      setIsLoadingMore(false);

      if (!listResult.ok) {
        setHasPaginationError(true);
        return;
      }

      setItems((currentItems) => {
        const nextItems = appendNotificationPage(currentItems, listResult.data.items);
        tabCacheRef.current[activeTab] = nextItems;
        return nextItems;
      });
      setPagination(listResult.data.pagination);
    },
    [
      activeTab,
      hasPaginationError,
      hasUserScrolledForPagination,
      isLoadingMore,
      pagination,
      setItems,
      status,
    ],
  );

  useEffect(() => {
    if (status !== 'normal' || hasUserScrolledForPagination || !pagination?.hasMore) {
      return noopCleanup;
    }

    const handleScroll = () => {
      setHasUserScrolledForPagination(true);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [hasUserScrolledForPagination, pagination?.hasMore, status]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      !sentinel ||
      !canAutoLoadNotificationsMore({
        hasPaginationError,
        hasUserScrolled: hasUserScrolledForPagination,
        isLoadingMore,
        pagination,
        status,
      })
    ) {
      return noopCleanup;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMoreNotifications();
        }
      },
      { rootMargin: '0px 0px 64px 0px' },
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [
    hasPaginationError,
    hasUserScrolledForPagination,
    isLoadingMore,
    loadMoreNotifications,
    pagination,
    status,
  ]);

  function handleTabChange(next: NotificationTab) {
    setActiveTab(next);
    router.replace(`/notifications?tab=${next}`);
  }

  async function writeReadStatus(notification: Notification) {
    if (notification.read_status) {
      return;
    }
    const result = await markNotificationAsRead(notification.id);
    if (!result.ok) {
      updateNotificationCacheReadStatus(tabCacheRef.current, notification.id, false);
      setItems((currentItems) =>
        currentItems.map((item) =>
          item.id === notification.id ? { ...item, read_status: false } : item,
        ),
      );
      setUnreadCount((prev) => prev + 1);
    }
  }

  function handleCardClick(notification: Notification) {
    const action = resolveNotificationClickAction(notification);
    if (action.shouldMarkAsRead) {
      updateNotificationCacheReadStatus(tabCacheRef.current, notification.id, true);
      markAsRead(notification.id);
      void writeReadStatus(notification);
    }
    if (action.href !== null) {
      router.push(action.href);
    }
  }

  function handleRetry() {
    statusRef.current = 'loading';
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
        hasPaginationError={hasPaginationError}
        isLoadingMore={isLoadingMore}
        isGlobalEmpty={isGlobalEmpty}
        isTabEmpty={isTabEmpty}
        items={filteredItems}
        onCardClick={handleCardClick}
        onLoadMoreRetry={() => {
          void loadMoreNotifications(true);
        }}
        onRetry={handleRetry}
        pagination={pagination}
        sentinelRef={sentinelRef}
        status={status}
      />
    </>
  );
}
