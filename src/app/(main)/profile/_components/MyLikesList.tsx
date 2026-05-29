'use client';

import { Toast } from 'antd-mobile';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getMyLikedReviews, unlikeReview } from '@/libs/api/profile';
import type { ProfileLikedReviewItem } from '@/types/profile';
import { LikedReviewCard } from './LikedReviewCard';

export function MyLikesList() {
  const likesCopy = appCopy.profilePage.likesPage;
  const [items, setItems] = useState<ProfileLikedReviewItem[] | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    async function loadLikes() {
      try {
        const nextItems = await getMyLikedReviews();
        if (mountedRef.current) {
          setItems(nextItems);
        }
      } catch {
        if (mountedRef.current) {
          setItems([]);
        }
      }
    }

    void loadLikes();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleUnlike = async (id: string) => {
    try {
      await unlikeReview(id);
      if (!mountedRef.current) {
        return;
      }
      setItems((prev) => prev?.filter((entry) => entry.id !== id) ?? prev);
      Toast.show({ icon: 'success', content: likesCopy.unlikedToast });
    } catch {
      // 模拟接口异常时保持当前点赞列表。
    }
  };

  if (items === null) {
    return (
      <section aria-hidden="true" className="flex flex-col gap-3 px-4 py-4">
        <div className="h-3 w-20 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-32 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
        <div className="h-32 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
          <Heart aria-hidden="true" className="size-7" strokeWidth={2} />
        </span>
        <p className="text-base font-semibold text-sy-text">{likesCopy.empty}</p>
        <p className="max-w-[260px] text-sm leading-6 text-sy-text-secondary">
          {likesCopy.emptyHint}
        </p>
        <Link
          className="inline-flex h-10 items-center rounded-sy-full bg-sy-primary px-6 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          href="/"
        >
          {likesCopy.goExplore}
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 px-4 py-4">
      <p className="px-1 text-xs text-sy-text-secondary">{likesCopy.countTemplate(items.length)}</p>
      {items.map((item) => (
        <LikedReviewCard item={item} key={item.id} onUnlike={handleUnlike} />
      ))}
    </section>
  );
}
