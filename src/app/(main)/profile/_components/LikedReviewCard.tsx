'use client';

import { ImageViewer } from 'antd-mobile';
import { Eye, Heart, MessageCircle, Star, ThumbsDown } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ProfileLikedReviewItem } from '@/types/profile';

export function LikedReviewCard(props: {
  item: ProfileLikedReviewItem;
  onUnlike: (id: string) => void;
}) {
  const homeCopy = appCopy.homePage.feed;
  const profileLikesCopy = appCopy.profilePage.likesPage;
  const { item } = props;

  return (
    <article className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <Link className="block" href={`/review/${item.reviewId}`}>
        <header className="flex items-center justify-between gap-2">
          <h3 className="truncate text-[14px] font-semibold text-sy-text">{item.storeName}</h3>
          <p
            aria-label={homeCopy.ratingAriaLabel(item.rating)}
            className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-sy-primary"
          >
            <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
            {item.rating.toFixed(1)}
          </p>
        </header>

        <p className="mt-1 text-xs text-sy-text-secondary">{item.authorName}</p>

        <div className="mt-2 flex gap-3">
          {item.thumb ? (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-sy-md bg-sy-primary-light">
              <button
                aria-label={`${item.storeName} 评价配图`}
                className="absolute inset-0 block h-full w-full text-left active:opacity-90"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (item.thumb) {
                    ImageViewer.show({
                      image: item.thumb,
                    });
                  }
                }}
                type="button"
              >
                <Image
                  alt={`${item.storeName} 评价配图`}
                  className="object-cover"
                  fill
                  sizes="64px"
                  src={item.thumb}
                />
              </button>
            </div>
          ) : null}
          <p className="line-clamp-2 flex-1 text-[13px] leading-6 text-sy-text">{item.summary}</p>
        </div>
      </Link>

      <footer className="mt-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-sy-text-secondary">
          <span className="shrink-0">{profileLikesCopy.likedAtTemplate(item.likedAt)}</span>
          <span
            aria-label={profileLikesCopy.likeCountTemplate(item.likeCount)}
            className="inline-flex items-center gap-0.5"
          >
            <Heart aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {item.likeCount}
          </span>
          <span
            aria-label={profileLikesCopy.dislikeCountTemplate(item.dislikeCount)}
            className="inline-flex items-center gap-0.5"
          >
            <ThumbsDown aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {item.dislikeCount}
          </span>
          <span
            aria-label={profileLikesCopy.commentCountTemplate(item.commentCount)}
            className="inline-flex items-center gap-0.5"
          >
            <MessageCircle aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {item.commentCount}
          </span>
          <span
            aria-label={profileLikesCopy.viewCountTemplate(item.viewCount)}
            className="inline-flex items-center gap-0.5"
          >
            <Eye aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {item.viewCount}
          </span>
        </div>
        <button
          aria-label={profileLikesCopy.unlikeAction}
          className="inline-flex shrink-0 items-center gap-1 rounded-sy-full bg-sy-primary-light px-3 py-1.5 text-xs text-sy-primary transition-colors active:opacity-80"
          onClick={() => {
            props.onUnlike(item.id);
          }}
          type="button"
        >
          <Heart aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
          {profileLikesCopy.unlikeAction}
        </button>
      </footer>
    </article>
  );
}
