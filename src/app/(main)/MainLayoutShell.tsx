'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { MainBottomNav } from './_components/MainBottomNav';
import { NotificationsProvider, useNotifications } from './_notifications/NotificationsContext';

function ShellInner(props: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const isReviewRoute = pathname.startsWith('/review/');
  const isRankingsRoute = pathname.startsWith('/rankings');
  const { unreadCount } = useNotifications();

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-sy-bg">
      <main
        className={`flex flex-1 flex-col ${
          isReviewRoute ? '' : 'pb-[calc(96px+env(safe-area-inset-bottom))]'
        } ${isRankingsRoute ? 'bg-sy-bg-card' : ''}`}
      >
        {props.children}
      </main>
      {isReviewRoute ? null : <MainBottomNav unreadCount={unreadCount} />}
    </div>
  );
}

export function MainLayoutShell(props: { children: ReactNode }) {
  return (
    <NotificationsProvider>
      <ShellInner>{props.children}</ShellInner>
    </NotificationsProvider>
  );
}
