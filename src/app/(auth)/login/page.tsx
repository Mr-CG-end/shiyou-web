'use client';

import Image from 'next/image';
import { useState } from 'react';
import { AuthBackground } from '@/components/auth/AuthBackground';
import type { AuthTabKey } from '@/components/auth/AuthFormPanel';
import { AuthFormPanel } from '@/components/auth/AuthFormPanel';

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<AuthTabKey>('phoneCode');

  return (
    <main className="relative min-h-dvh bg-sy-bg-card">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
        <Image
          alt=""
          className="scale-105 object-cover opacity-70 blur-md"
          fill
          priority
          sizes="100vw"
          src="/assets/images/auth-background.png"
        />
        <div className="absolute inset-0 bg-sy-bg-card/35" />
      </div>

      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
        <AuthBackground />
        <AuthFormPanel activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </main>
  );
}
