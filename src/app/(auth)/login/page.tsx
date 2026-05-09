'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { safeRedirect } from '@/libs/auth/redirect';
import { getSession } from '@/libs/auth/session';
import { AuthBackground } from './_components/AuthBackground';
import type { AuthTabKey } from './_components/AuthFormPanel';
import { AuthFormPanel } from './_components/AuthFormPanel';

function tabKeyFromQuery(value: string | null): AuthTabKey {
  if (value === 'password') {
    return 'password';
  }
  return 'phoneCode';
}

function tabKeyToQuery(value: AuthTabKey): string {
  return value === 'password' ? 'password' : 'code';
}

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabKeyFromQuery(tabParam);
  const redirect = safeRedirect(searchParams.get('redirect'));

  // Two responsibilities are intentionally combined to avoid an effect race:
  //   1. Already-authenticated visitors must be bounced to their target page.
  //   2. Otherwise, when the URL is missing `tab`, normalize it to `tab=code`.
  // Running them as separate effects allowed the second router.replace to
  // overwrite the redirect issued by the first one.
  useEffect(() => {
    if (getSession() !== null) {
      router.replace(redirect);
      return;
    }
    if (tabParam === null) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', 'code');
      router.replace(`/login?${params.toString()}`);
    }
  }, [router, redirect, tabParam, searchParams]);

  const navigateToTab = (next: AuthTabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tabKeyToQuery(next));
    router.replace(`/login?${params.toString()}`);
  };

  const handleTabChange = (next: AuthTabKey) => {
    navigateToTab(next);
  };

  const handleForgotPassword = () => {
    navigateToTab('phoneCode');
  };

  return (
    <main className="relative min-h-dvh bg-sy-bg-card">
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
        <AuthBackground />
        <AuthFormPanel
          activeTab={activeTab}
          onForgotPassword={handleForgotPassword}
          onTabChange={handleTabChange}
          redirect={redirect}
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
