import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MainBottomNav } from './MainBottomNav';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('MainBottomNav', () => {
  it('keeps guest icons visible while routing auth-required tabs to login', () => {
    const html = renderToStaticMarkup(
      createElement(MainBottomNav, { isAuthenticated: false, unreadCount: 8 }),
    );

    expect(html).toContain('href="/login?redirect=%2Fnotifications"');
    expect(html).toContain('href="/login?redirect=%2Fprofile"');
    expect(html).toContain('href="/login?redirect=%2Fpublish"');
    expect(html).toContain('通知');
    expect(html).toContain('我的');
    expect(html).not.toContain('8 条未读通知');
  });

  it('shows the notification badge for authenticated users', () => {
    const html = renderToStaticMarkup(
      createElement(MainBottomNav, { isAuthenticated: true, unreadCount: 8 }),
    );

    expect(html).toContain('href="/notifications"');
    expect(html).toContain('8 条未读通知');
  });
});
