'use client';

import { Dialog, Toast } from 'antd-mobile';
import { ChevronRight, KeyRound, LogOut, Mail, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { maskEmail, maskPhone } from '@/libs/account/mask';
import { getAccountInfo, logout } from '@/libs/api/account';
import { setExplicitLogoutFlag } from '@/libs/auth/session';
import type { AccountInfo } from '@/types/account';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; info: AccountInfo };

function SkeletonRows() {
  return (
    <div aria-hidden="true" className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="flex flex-col gap-4">
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
      </div>
    </div>
  );
}

export function AccountSecurityList() {
  const copy = appCopy.profilePage.settingsPage;
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loggingOut, setLoggingOut] = useState(false);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await getAccountInfo();
    if (!mountedRef.current) {
      return;
    }
    setState(result.ok ? { status: 'ready', info: result.data } : { status: 'error' });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const handleLogout = useCallback(async () => {
    if (loggingOut) {
      return;
    }
    try {
      const confirmed = await Dialog.confirm({
        title: copy.logout.confirmTitle,
        content: copy.logout.confirmContent,
        confirmText: copy.logout.confirmOk,
        cancelText: copy.logout.confirmCancel,
      });
      if (!confirmed) {
        return;
      }
      setLoggingOut(true);
      setExplicitLogoutFlag();
      await logout();
      // logout() 已清本地 session；无论后端结果如何都跳回首页。
      router.replace('/');
    } catch {
      if (mountedRef.current) {
        setLoggingOut(false);
        Toast.show({ icon: 'fail', content: copy.logout.failedToast });
      }
    }
  }, [copy.logout, loggingOut, router]);

  if (state.status === 'loading') {
    return (
      <section className="flex flex-1 flex-col gap-6 px-4 py-4">
        <SkeletonRows />
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-sm text-sy-text-secondary">{copy.loadError}</p>
        <button
          className="inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          onClick={() => {
            void load();
          }}
          type="button"
        >
          {copy.retry}
        </button>
      </section>
    );
  }

  const { info } = state;
  const rows = [
    {
      key: 'password',
      icon: KeyRound,
      label: info.hasPassword ? copy.passwordChangeLabel : copy.passwordSetLabel,
      value: copy.passwordHint,
      href: '/profile/settings/password',
    },
    {
      key: 'phone',
      icon: Smartphone,
      label: copy.phoneLabel,
      value: maskPhone(info.phone),
      href: '/profile/settings/phone',
    },
    {
      key: 'email',
      icon: Mail,
      label: copy.emailLabel,
      value: info.email ? maskEmail(info.email) : copy.emailUnbound,
      href: '/profile/settings/email',
    },
  ];

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-4">
      <div className="rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <h2 className="px-4 pt-4 pb-2 text-sm font-semibold text-sy-text">
          {copy.accountSectionTitle}
        </h2>
        <ul className="divide-y divide-sy-bg/80">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.key}>
                <Link
                  className="flex items-center gap-3 px-4 py-4 active:opacity-70"
                  href={row.href}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sy-bg text-sy-primary">
                    <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-sy-text">
                    {row.label}
                  </span>
                  <span className="shrink-0 text-xs text-sy-text-secondary">{row.value}</span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-sy-text/30" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <button
        className="flex items-center justify-center gap-2 rounded-sy-lg bg-sy-bg-card py-3.5 text-sm font-medium text-sy-error shadow-sy-sm transition-colors active:bg-rose-50 disabled:opacity-60"
        disabled={loggingOut}
        onClick={() => {
          void handleLogout();
        }}
        type="button"
      >
        <LogOut aria-hidden="true" className="size-4" strokeWidth={2} />
        {copy.logout.action}
      </button>
    </section>
  );
}
