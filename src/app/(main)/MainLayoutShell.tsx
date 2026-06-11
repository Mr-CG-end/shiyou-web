'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { createContext, use, useEffect, useState } from 'react';
import { getCurrentUser } from '@/libs/auth/current-user';
import { consumeExplicitLogoutFlag } from '@/libs/auth/session';
import { MainBottomNav } from './_components/MainBottomNav';
import { NotificationsProvider, useNotifications } from './_notifications/NotificationsContext';
import { NotificationsRealtimeBridge } from './_notifications/NotificationsRealtimeBridge';
import { CurrentSchoolProvider } from './_school/CurrentSchoolContext';
import { buildLoginRedirectHref, isAuthRequiredPath } from './auth-required-routes';

const BottomNavVisibilityContext = createContext<((next: boolean) => void) | undefined>(undefined);

/**
 * 子页面在挂载期间临时隐藏主壳底部主导航的 hook。
 * 用例：店铺详情 unavailable 整页空态需要"仅保留顶部导航"。卸载时自动恢复显示。
 * @param hidden 是否隐藏；传入 false / 卸载都会恢复显示。
 */
export function useHideMainBottomNav(hidden: boolean): void {
  const setHidden = use(BottomNavVisibilityContext);
  useEffect(() => {
    if (setHidden && hidden) {
      setHidden(true);
    }

    return () => {
      if (setHidden && hidden) {
        setHidden(false);
      }
    };
  }, [hidden, setHidden]);
}

function ShellInner(props: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const isReviewRoute = pathname.startsWith('/review/');
  const isStoreRoute = pathname.startsWith('/store/');
  const isPublishRoute = pathname.startsWith('/publish');
  const isSearchRoute = pathname.startsWith('/search');
  const isProfileSubRoute = pathname.startsWith('/profile/');
  const isRankingsRoute = pathname.startsWith('/rankings');
  const { hasAuthChecked, isAuthenticated, unreadCount } = useNotifications();
  const [hiddenByPage, setHiddenByPage] = useState(false);

  const showBottomNav =
    !isReviewRoute &&
    !isStoreRoute &&
    !isPublishRoute &&
    !isSearchRoute &&
    !isProfileSubRoute &&
    !hiddenByPage;
  const isProtectedPath = isAuthRequiredPath(pathname);
  const shouldBlockProtectedContent = isProtectedPath && (!hasAuthChecked || !isAuthenticated);

  useEffect(() => {
    if (hasAuthChecked && !isAuthenticated && isProtectedPath) {
      if (consumeExplicitLogoutFlag()) {
        return;
      }
      const searchSuffix = window.location.search;
      router.replace(buildLoginRedirectHref(pathname, searchSuffix));
    }
  }, [hasAuthChecked, isAuthenticated, isProtectedPath, pathname, router]);

  useEffect(() => {
    if (hasAuthChecked && isAuthenticated) {
      void getCurrentUser();
    }
  }, [hasAuthChecked, isAuthenticated]);

  return (
    <BottomNavVisibilityContext.Provider value={setHiddenByPage}>
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-sy-bg">
        <main
          className={`flex flex-1 flex-col ${
            showBottomNav ? 'pb-[calc(96px+env(safe-area-inset-bottom))]' : ''
          } ${isRankingsRoute ? 'bg-sy-bg-card' : ''}`}
        >
          {shouldBlockProtectedContent ? null : props.children}
        </main>
        {showBottomNav ? (
          <MainBottomNav isAuthenticated={isAuthenticated} unreadCount={unreadCount} />
        ) : null}
      </div>
    </BottomNavVisibilityContext.Provider>
  );
}

export function MainLayoutShell(props: { children: ReactNode }) {
  return (
    <CurrentSchoolProvider>
      <NotificationsProvider>
        <NotificationsRealtimeBridge />
        <ShellInner>{props.children}</ShellInner>
      </NotificationsProvider>
    </CurrentSchoolProvider>
  );
}
