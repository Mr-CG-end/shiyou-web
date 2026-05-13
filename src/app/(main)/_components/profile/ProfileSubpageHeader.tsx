'use client';

import { ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

// 个人中心子页面通用顶部栏：左侧返回按钮、居中标题、可选右槽。
// 客户端组件，因需要使用 useRouter().back()。
// onBack 为可选自定义返回行为，未提供时调用 router.back()。
export function ProfileSubpageHeader(props: {
  title: string;
  rightSlot?: ReactNode;
  onBack?: () => void;
}) {
  const router = useRouter();
  const handleBack = () => {
    if (props.onBack) {
      props.onBack();
      return;
    }
    router.back();
  };

  return (
    <header className="sticky top-0 z-30 flex h-11 items-center justify-between border-b border-sy-border bg-sy-bg-card pt-[env(safe-area-inset-top)]">
      <button
        aria-label="返回"
        className="flex h-11 w-11 items-center justify-center text-sy-text active:opacity-60"
        onClick={handleBack}
        type="button"
      >
        <ChevronLeft className="size-5" strokeWidth={2.2} />
      </button>
      <h1 className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-sy-text">
        {props.title}
      </h1>
      <div className="flex h-11 min-w-11 items-center justify-end pr-3">
        {props.rightSlot ?? null}
      </div>
    </header>
  );
}
