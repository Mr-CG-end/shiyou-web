'use client';

import { createContext, useContext, useState } from 'react';
import {
  getUnreadCount,
  markAsRead as markAsReadPure,
  MOCK_NOTIFICATIONS,
} from '@/content/mock/notifications';
import type { Notification } from '@/content/mock/notifications';

type NotificationsContextValue = {
  items: readonly Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  reset: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider(props: { children: React.ReactNode }) {
  const [items, setItems] = useState<readonly Notification[]>(MOCK_NOTIFICATIONS);

  function markAsRead(id: string) {
    setItems((prev) => markAsReadPure(prev, id));
  }

  function reset() {
    setItems(MOCK_NOTIFICATIONS);
  }

  return (
    <NotificationsContext value={{ items, unreadCount: getUnreadCount(items), markAsRead, reset }}>
      {props.children}
    </NotificationsContext>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return ctx;
}
