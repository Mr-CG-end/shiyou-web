'use client';

import { Dialog, Toast } from 'antd-mobile';
import { PenLine } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { deleteMyReview, getMyReviews } from '@/libs/api/profile';
import type { ProfileReviewItem } from '@/types/profile';
import { MyReviewCard } from './MyReviewCard';

export function MyReviewsList() {
  const reviewsCopy = appCopy.profilePage.reviewsPage;
  const [reviews, setReviews] = useState<ProfileReviewItem[] | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    async function loadReviews() {
      try {
        const nextReviews = await getMyReviews();
        if (mountedRef.current) {
          setReviews(nextReviews);
        }
      } catch {
        if (mountedRef.current) {
          setReviews([]);
        }
      }
    }

    void loadReviews();

    return () => {
      mountedRef.current = false;
    };
  }, []);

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
      await deleteMyReview(id);
      if (!mountedRef.current) {
        return;
      }
      setReviews((prev) => prev?.filter((review) => review.id !== id) ?? prev);
      Toast.show({ icon: 'success', content: reviewsCopy.deletedToast });
    } catch {
      // Dialog 关闭、取消或接口异常时，保持当前列表。
    }
  };

  if (reviews === null) {
    return (
      <section aria-hidden="true" className="flex flex-col gap-3 px-4 py-4">
        <div className="h-3 w-20 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
        <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
      </section>
    );
  }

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
