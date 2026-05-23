'use client';

import { Toast } from 'antd-mobile';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { profileMockLikedReviews } from '@/content/mock/profile';
import { LikedReviewCard } from './LikedReviewCard';

export function MyLikesList() {
  const likesCopy = appCopy.profilePage.likesPage;
  const [items, setItems] = useState(profileMockLikedReviews);

  const handleUnlike = (id: string) => {
    setItems((prev) => prev.filter((entry) => entry.id !== id));
    Toast.show({ icon: 'success', content: likesCopy.unlikedToast });
  };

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
