import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MainLayoutShell } from './MainLayoutShell';

let pathname = '/';

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({
    replace: vi.fn(),
  }),
}));

vi.mock('./_components/MainBottomNav', () => ({
  MainBottomNav: () => createElement('nav', { 'data-testid': 'main-bottom-nav' }),
}));

vi.mock('./_notifications/NotificationsContext', () => ({
  NotificationsProvider: ({ children }: { children: React.ReactNode }) =>
    createElement('div', null, children),
  useNotifications: () => ({
    hasAuthChecked: true,
    isAuthenticated: true,
    unreadCount: 0,
  }),
}));

vi.mock('./_notifications/NotificationsRealtimeBridge', () => ({
  NotificationsRealtimeBridge: () => null,
}));

describe('MainLayoutShell', () => {
  beforeEach(() => {
    pathname = '/';
  });

  it('hides the main bottom navigation on the search page', () => {
    pathname = '/search';

    const html = renderToStaticMarkup(
      createElement(MainLayoutShell, null, createElement('main', null, 'search page')),
    );

    expect(html).not.toContain('data-testid="main-bottom-nav"');
  });

  it('shows the bottom navigation on the main profile page, but hides it on profile subpages', () => {
    // 主个人中心页面应显示底部导航栏
    pathname = '/profile';
    const profileHtml = renderToStaticMarkup(
      createElement(MainLayoutShell, null, createElement('main', null, 'profile page')),
    );
    expect(profileHtml).toContain('data-testid="main-bottom-nav"');

    // 个人中心子页面应隐藏底部导航栏
    pathname = '/profile/edit';
    const editHtml = renderToStaticMarkup(
      createElement(MainLayoutShell, null, createElement('main', null, 'profile edit page')),
    );
    expect(editHtml).not.toContain('data-testid="main-bottom-nav"');

    // 个人中心设置页面应隐藏底部导航栏
    pathname = '/profile/settings';
    const settingsHtml = renderToStaticMarkup(
      createElement(MainLayoutShell, null, createElement('main', null, 'settings page')),
    );
    expect(settingsHtml).not.toContain('data-testid="main-bottom-nav"');
  });
});
