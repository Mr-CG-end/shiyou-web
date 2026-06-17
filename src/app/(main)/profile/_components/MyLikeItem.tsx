'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Toast } from 'antd-mobile';
import { HeartOff, ImageOff, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { toggleReviewLikeAccepted } from '@/libs/api/review-detail';
import { removeReviewFromProfileLikesCache } from '@/libs/query/review-cache';
import type { ReviewFeedItem } from '@/types/home';

type MyLikeItemProps = {
  item: ReviewFeedItem;
  onRemove?: (id: string) => void;
};

export function MyLikeItem({ item, onRemove }: MyLikeItemProps) {
  const copy = appCopy.profilePage.likesPage;
  const queryClient = useQueryClient();
  const [unliking, setUnliking] = useState(false);
  const unlikingRef = useRef(false);
  const [storeThumbFailed, setStoreThumbFailed] = useState(false);

  const handleUnlike = async () => {
    if (unlikingRef.current) {
      return;
    }

    try {
      unlikingRef.current = true;
      setUnliking(true);
      const result = await toggleReviewLikeAccepted(item.id);
      if (result.ok) {
        removeReviewFromProfileLikesCache(queryClient, item.id);
        void queryClient.invalidateQueries({ queryKey: ['profile-likes'] });
        onRemove?.(item.id);
        Toast.show({ icon: 'success', content: copy.unlikedToast });
      } else {
        Toast.show({ icon: 'fail', content: result.error.message });
      }
    } catch {
      Toast.show({ icon: 'fail', content: copy.unlikeErrorToast });
    } finally {
      unlikingRef.current = false;
      setUnliking(false);
    }
  };

  return (
    <article className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
      <div className="flex items-start gap-3">
        <Link
          className="bg-sy-bg-secondary relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border"
          href={`/review/${item.id}`}
        >
          {!item.storeThumb || storeThumbFailed ? (
            <ImageOff className="size-4 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
          ) : (
            <Image
              alt={appCopy.homePage.feed.storeThumbAltTemplate(item.storeName)}
              className="object-cover"
              fill
              onError={() => {
                setStoreThumbFailed(true);
              }}
              sizes="48px"
              src={item.storeThumb}
            />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            className="flex min-w-0 items-start justify-between gap-2"
            href={`/review/${item.id}`}
          >
            <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-sy-text">
              {item.storeName}
            </h3>
            <p className="flex shrink-0 items-center justify-end gap-0.5 text-xs font-semibold text-sy-primary">
              <Star aria-hidden="true" className="size-3 fill-sy-primary" strokeWidth={2} />
              {item.rating.toFixed(1)}
            </p>
          </Link>
          <Link className="mt-1 block" href={`/review/${item.id}`}>
            <p className="line-clamp-2 text-xs leading-5 text-sy-text-secondary">{item.body}</p>
          </Link>
        </div>
      </div>

      {item.images.length > 0 ? (
        <Link className="mt-3 block" href={`/review/${item.id}`}>
          <div className="flex gap-1.5 overflow-hidden rounded-sy-md">
            {item.images.slice(0, 3).map((image, index) => (
              <div
                key={`${image.src}-${index}`}
                className="bg-sy-bg-secondary relative h-16 flex-1"
              >
                <Image
                  alt={appCopy.homePage.feed.imageAltTemplate(item.storeName, index + 1)}
                  className="object-cover"
                  fill
                  sizes="100px"
                  src={image.src}
                />
              </div>
            ))}
            {/* 补齐空白格 */}
            {Array.from({ length: Math.max(0, 3 - item.images.length) }).map((_, idx) => (
              <div key={`empty-${idx}`} className="flex-1" />
            ))}
          </div>
        </Link>
      ) : null}

      <div className="mt-3 flex items-center justify-between border-t border-sy-border/50 pt-3">
        <div className="flex items-center gap-2">
          <div className="bg-sy-bg-secondary relative size-5 overflow-hidden rounded-sy-full">
            <Image
              alt={item.author.name}
              className="object-cover"
              fill
              sizes="20px"
              src={item.author.avatar}
            />
          </div>
          <span className="text-[11px] text-sy-text-placeholder">{item.author.name}</span>
        </div>

        <button
          className="hover:bg-sy-bg-secondary inline-flex items-center gap-1.5 rounded-sy-full border border-sy-border/50 bg-sy-bg px-3 py-1.5 text-xs text-sy-text-secondary transition-all active:scale-95 disabled:opacity-50"
          disabled={unliking}
          onClick={handleUnlike}
          type="button"
        >
          <HeartOff className="size-3.5" strokeWidth={2} />
          {copy.unlikeAction}
        </button>
      </div>
    </article>
  );
}
