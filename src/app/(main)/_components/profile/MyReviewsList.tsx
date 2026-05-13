'use client';

import { Dialog, Toast } from 'antd-mobile';
import { PenLine } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { profileMockReviews } from '@/content/mock/profile';
import { MyReviewCard } from './MyReviewCard';

export function MyReviewsList() {
  const reviewsCopy = appCopy.profilePage.reviewsPage;
  const [reviews, setReviews] = useState(profileMockReviews);
  // 标记组件挂载状态，Dialog.confirm 异步等待中若组件卸载则不再 setState。
  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  const handleDelete = async (id: string) => {
    try {
      const result = await Dialog.confirm({
        title: reviewsCopy.deleteConfirmTitle,
        content: reviewsCopy.deleteConfirmContent,
        confirmText: reviewsCopy.deleteConfirmOk,
        cancelText: reviewsCopy.deleteConfirmCancel,
      });
      if (!result || !mountedRef.current) {
        return;
      }
      setReviews((prev) => prev.filter((review) => review.id !== id));
      Toast.show({ icon: 'success', content: reviewsCopy.deletedToast });
    } catch {
      // Dialog 关闭/异常视为放弃删除，保持当前列表
    }
  };

  if (reviews.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-sy-full bg-rose-50 text-rose-400">
          <PenLine aria-hidden="true" className="size-7" strokeWidth={2} />
        </span>
        <p className="max-w-[260px] text-sm leading-6 text-sy-text-secondary">
          {reviewsCopy.empty}
        </p>
        <Link
          className="inline-flex h-10 items-center rounded-sy-full bg-sy-primary px-6 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          href="/publish"
        >
          {reviewsCopy.publishCta}
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 px-4 py-4">
      <p className="px-1 text-xs text-sy-text-secondary">
        {reviewsCopy.countTemplate(reviews.length)}
      </p>
      {reviews.map((review) => (
        <MyReviewCard item={review} key={review.id} onDelete={handleDelete} />
      ))}
    </section>
  );
}
