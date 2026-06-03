'use client';

import { Bell, Home, Plus, Trophy, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { appCopy } from '@/content/copy';
import { formatBadgeDisplay } from '@/content/mock/notifications';
import { buildLoginRedirectHref, isAuthRequiredPath } from '../auth-required-routes';

type TabKey = 'home' | 'rankings' | 'publish' | 'notifications' | 'profile';

type TabItem = {
  key: TabKey;
  href: string;
  label: string;
  icon: typeof Home;
};

const TAB_ITEMS: TabItem[] = [
  { key: 'home', href: '/', label: appCopy.mainNav.home, icon: Home },
  { key: 'rankings', href: '/rankings', label: appCopy.mainNav.rankings, icon: Trophy },
  { key: 'publish', href: '/publish', label: appCopy.mainNav.publish, icon: Plus },
  {
    key: 'notifications',
    href: '/notifications',
    label: appCopy.mainNav.notifications,
    icon: Bell,
  },
  { key: 'profile', href: '/profile', label: appCopy.mainNav.profile, icon: User },
];

function isTabActive(currentPath: string, item: TabItem): boolean {
  if (item.key === 'home') {
    return currentPath === '/';
  }
  return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
}

type MainBottomNavProps = {
  isAuthenticated: boolean;
  unreadCount: number;
};

export function MainBottomNav({ isAuthenticated, unreadCount }: MainBottomNavProps) {
  const pathname = usePathname() ?? '/';
  const badgeDisplay = isAuthenticated ? formatBadgeDisplay(unreadCount) : null;

  return (
    <nav
      aria-label={appCopy.mainNav.ariaLabel}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md"
    >
      <div className="pointer-events-auto border-t border-sy-border bg-sy-bg-card pb-[env(safe-area-inset-bottom)]">
        <ul className="grid h-16 grid-cols-5 items-center">
          {TAB_ITEMS.map((item) => {
            const active = isTabActive(pathname, item);
            if (item.key === 'publish') {
              const href =
                isAuthenticated || !isAuthRequiredPath(item.href)
                  ? item.href
                  : buildLoginRedirectHref(item.href, '');

              return (
                <li className="relative flex justify-center self-start" key={item.key}>
                  <Link
                    aria-label={appCopy.mainNav.publishAriaLabel}
                    className="-mt-5 inline-flex size-14 items-center justify-center rounded-sy-full bg-sy-primary text-white shadow-sy-md ring-4 ring-sy-bg-card transition-colors hover:bg-sy-primary-hover"
                    href={href}
                  >
                    <Plus aria-hidden="true" className="size-6 text-white" strokeWidth={2.5} />
                  </Link>
                </li>
              );
            }

            const Icon = item.icon;
            const showBadge = item.key === 'notifications' && badgeDisplay !== null && !active;
            const tabColorClass = active
              ? 'text-sy-primary'
              : 'text-sy-text-placeholder group-hover:text-sy-text-secondary';
            const href =
              isAuthenticated || !isAuthRequiredPath(item.href)
                ? item.href
                : buildLoginRedirectHref(item.href, '');

            return (
              <li className="flex justify-center" key={item.key}>
                <Link
                  aria-current={active ? 'page' : undefined}
                  className="group flex h-14 w-full items-center justify-center text-[11px]"
                  href={href}
                >
                  <span
                    className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${tabColorClass}`}
                  >
                    <span className="relative">
                      <Icon
                        aria-hidden="true"
                        className="size-[22px]"
                        strokeWidth={active ? 2 : 1.8}
                      />
                      {showBadge ? (
                        <span
                          aria-label={appCopy.mainNav.notificationsBadgeAriaLabel(unreadCount)}
                          className="absolute -top-1 -right-2 inline-flex h-4 min-w-4 items-center justify-center rounded-sy-full bg-sy-primary px-1 text-[10px] font-medium text-sy-primary-foreground"
                        >
                          <span aria-hidden="true">{badgeDisplay}</span>
                        </span>
                      ) : null}
                    </span>
                    <span className={active ? 'font-medium' : ''}>{item.label}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
