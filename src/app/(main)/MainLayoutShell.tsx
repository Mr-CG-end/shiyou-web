'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { MainBottomNav } from './_components/MainBottomNav';

export function MainLayoutShell(props: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const isReviewRoute = pathname.startsWith('/review/');

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-sy-bg">
      <main
        className={`flex flex-1 flex-col ${
          isReviewRoute ? '' : 'pb-[calc(96px+env(safe-area-inset-bottom))]'
        }`}
      >
        {props.children}
      </main>
      {isReviewRoute ? null : <MainBottomNav />}
    </div>
  );
}
