'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import type { SetStateAction } from 'react';
import { markAsRead as markAsReadPure } from '@/content/mock/notifications';
import type { Notification } from '@/content/mock/notifications';

type NotificationsContextValue = {
  items: readonly Notification[];
  unreadCount: number;
  hasAuthChecked: boolean;
  isAuthenticated: boolean;
  setHasAuthChecked: (value: SetStateAction<boolean>) => void;
  setItems: (value: SetStateAction<readonly Notification[]>) => void;
  setIsAuthenticated: (value: SetStateAction<boolean>) => void;
  setUnreadCount: (value: SetStateAction<number>) => void;
  markAsRead: (id: string) => void;
  reset: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

type NotificationsState = {
  items: readonly Notification[];
  unreadCount: number;
};

export function NotificationsProvider(props: { children: React.ReactNode }) {
  const [notificationsState, setNotificationsState] = useState<NotificationsState>({
    items: [],
    unreadCount: 0,
  });
  const [hasAuthChecked, setHasAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { items, unreadCount } = notificationsState;

  const setItems = useCallback((value: SetStateAction<readonly Notification[]>) => {
    setNotificationsState((prev) => ({
      ...prev,
      items: typeof value === 'function' ? value(prev.items) : value,
    }));
  }, []);

  const setUnreadCount = useCallback((value: SetStateAction<number>) => {
    setNotificationsState((prev) => ({
      ...prev,
      unreadCount: typeof value === 'function' ? value(prev.unreadCount) : value,
    }));
  }, []);

  function markAsRead(id: string) {
    setNotificationsState((prev) => {
      const target = prev.items.find((n) => n.id === id);
      return {
        items: markAsReadPure(prev.items, id),
        unreadCount:
          target && !target.read_status ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount,
      };
    });
  }

  function reset() {
    setNotificationsState({ items: [], unreadCount: 0 });
    setHasAuthChecked(true);
    setIsAuthenticated(false);
  }

  return (
    <NotificationsContext
      value={{
        items,
        unreadCount,
        hasAuthChecked,
        isAuthenticated,
        setHasAuthChecked,
        setItems,
        setIsAuthenticated,
        setUnreadCount,
        markAsRead,
        reset,
      }}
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
