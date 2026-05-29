'use client';

import { createContext, useContext, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { markAsRead as markAsReadPure } from '@/content/mock/notifications';
import type { Notification } from '@/content/mock/notifications';

type NotificationsContextValue = {
  items: readonly Notification[];
  unreadCount: number;
  setItems: Dispatch<SetStateAction<readonly Notification[]>>;
  setUnreadCount: Dispatch<SetStateAction<number>>;
  markAsRead: (id: string) => void;
  reset: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider(props: { children: React.ReactNode }) {
  const [items, setItems] = useState<readonly Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  function markAsRead(id: string) {
    setItems((prev) => markAsReadPure(prev, id));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }

  function reset() {
    setItems([]);
    setUnreadCount(0);
  }

  return (
    <NotificationsContext
      value={{ items, unreadCount, setItems, setUnreadCount, markAsRead, reset }}
    >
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
