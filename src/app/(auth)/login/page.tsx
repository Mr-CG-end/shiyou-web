'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { safeRedirect } from '@/libs/auth/redirect';
import { getSession, restoreSession } from '@/libs/auth/session';
import type { AuthTabChangeReason, AuthTabKey } from './_components/auth-tabs';
import {
  shouldShowResetPasswordHint,
  tabKeyFromQuery,
  tabKeyToQuery,
} from './_components/auth-tabs';
import { AuthBackground } from './_components/AuthBackground';
import { AuthFormPanel } from './_components/AuthFormPanel';

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabKeyFromQuery(tabParam);
  const redirect = safeRedirect(searchParams.get('redirect'));
  const [showResetPasswordHint, setShowResetPasswordHint] = useState(false);
  const [isSessionChecked, setIsSessionChecked] = useState(false);

  // These responsibilities are intentionally combined to avoid an effect race:
  //   1. Already-authenticated visitors must be bounced to their target page.
  //   2. Cookie-backed sessions must be restored before the login UI appears.
  //   3. Otherwise, when the URL is missing `tab`, normalize it to `tab=code`.
  // Running them as separate effects allowed the second router.replace to
  // overwrite the redirect issued by the first one.
  useEffect(() => {
    let ignored = false;

    async function syncLoginRoute() {
      let session = null;
      try {
        session = getSession() ?? (await restoreSession());
      } catch (error) {
        console.error('Failed to restore session:', error);
      }

      // 已登录访客跳转到目标页；导航受 ignored 守卫，避免重复跳转。
      if (session !== null) {
        if (!ignored) {
          router.replace(redirect);
        }
        return;
      }

      // 未登录时无条件展示登录表单：会话检查可能因 Suspense / searchParams
      // 在 await 期间触发 effect 重挂载（ignored=true）。若让 ignored 拦住这里，
      // 游客（refresh 必然失败）会被永久卡在空白页，等于无法进入登录页。
      setIsSessionChecked(true);

      if (!ignored && tabParam === null) {
        const params = new URLSearchParams(searchParams.toString());
        params.set('tab', 'code');
        router.replace(`/login?${params.toString()}`);
      }
    }

    void syncLoginRoute();
    return () => {
      ignored = true;
    };
  }, [router, redirect, tabParam, searchParams]);

  const navigateToTab = (next: AuthTabKey, reason: AuthTabChangeReason = 'direct') => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tabKeyToQuery(next));
    setShowResetPasswordHint(shouldShowResetPasswordHint(next, reason));
    router.replace(`/login?${params.toString()}`);
  };

  const handleTabChange = (next: AuthTabKey) => {
    navigateToTab(next);
  };

  const handleForgotPassword = () => {
    navigateToTab('phoneCode', 'forgotPassword');
  };

  if (!isSessionChecked) {
    return null;
  }

  return (
    <main className="relative min-h-dvh bg-sy-bg-card">
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
        <AuthBackground />
        <AuthFormPanel
          activeTab={activeTab}
          onForgotPassword={handleForgotPassword}
          onTabChange={handleTabChange}
          redirect={redirect}
          showResetPasswordHint={showResetPasswordHint}
        />
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}
