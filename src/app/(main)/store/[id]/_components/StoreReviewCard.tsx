'use client';

import { ImageViewer } from 'antd-mobile';
import { MessageCircle, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { StoreDetailReviewItem } from '@/content/mock/store-detail';

const copy = appCopy.storeDetailPage.reviewCard;

export function StoreReviewCard({
  review,
  storeName,
}: {
  review: StoreDetailReviewItem;
  storeName: string;
}) {
  const totalImages = review.imagesTotalCount ?? review.images.length;
  const visibleImages = review.images.slice(0, 3);
  const overflowCount = totalImages - visibleImages.length;

  return (
    <li>
      <Link
        aria-label={copy.enterReviewAriaLabel(storeName, review.authorName)}
        className="block py-3 transition-colors active:bg-sy-primary-light"
        href={`/review/${review.id}`}
      >
        <header className="flex items-start gap-2.5">
          <div className="relative size-9 shrink-0 overflow-hidden rounded-sy-full bg-sy-primary-light">
            {review.authorAvatarUrl ? (
              <Image
                alt={copy.authorAvatarAltTemplate(review.authorName)}
                className="object-cover"
                fill
                sizes="36px"
                src={review.authorAvatarUrl}
              />
            ) : (
              <span className="flex size-full items-center justify-center text-[12px] text-sy-primary">
                {review.authorName.slice(0, 1)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[14px] font-bold text-sy-text">
                {review.authorName}
              </span>
              {review.verified ? (
                <span className="shrink-0 rounded-sy-sm bg-sy-success-light px-1 text-[10px] text-sy-success">
                  {copy.verifiedLabel}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-[11px] text-sy-text-placeholder">{review.publishedAt}</p>
          </div>

          <div
            aria-label={copy.ratingAriaLabel(review.rating)}
            className="flex shrink-0 items-center gap-0.5 text-sy-primary"
          >
            <Star aria-hidden="true" className="size-3 fill-current" strokeWidth={0} />
            <span className="text-[14px] leading-none font-bold">{review.rating.toFixed(1)}</span>
          </div>
        </header>

        <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-sy-text">
          {review.contentSummary}
        </p>

        {visibleImages.length > 0 ? (
          <ul className="mt-2 grid grid-cols-3 gap-1.5">
            {visibleImages.map((src, index) => (
              <li
                className="relative aspect-square overflow-hidden rounded-sy-md bg-sy-primary-light"
                key={src}
              >
                <button
                  aria-label={copy.imageAltTemplate(storeName, index + 1)}
                  className="absolute inset-0 block h-full w-full text-left active:opacity-90"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    ImageViewer.Multi.show({
                      images: review.images,
                      defaultIndex: index,
                    });
                  }}
                  type="button"
                >
                  <Image
                    alt={copy.imageAltTemplate(storeName, index + 1)}
                    className="object-cover"
                    fill
                    sizes="(max-width: 448px) 30vw, 130px"
                    src={src}
                  />
                </button>
                {index === visibleImages.length - 1 && overflowCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-sy-text/40 text-[14px] font-medium text-sy-primary-foreground"
                  >
                    {copy.moreImagesTemplate(overflowCount)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <footer className="mt-2.5 flex items-center justify-end gap-4 text-[11px] text-sy-text-secondary">
          <span
            aria-label={copy.likesAriaLabel(review.metrics.likes)}
            className="inline-flex items-center gap-1"
          >
            <ThumbsUp aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {review.metrics.likes}
          </span>
          <span
            aria-label={copy.dislikesAriaLabel(review.metrics.dislikes)}
            className="inline-flex items-center gap-1"
          >
            <ThumbsDown aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {review.metrics.dislikes}
          </span>
          <span
            aria-label={copy.commentsAriaLabel(review.metrics.comments)}
            className="inline-flex items-center gap-1"
          >
            <MessageCircle aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            {review.metrics.comments}
          </span>
        </footer>
      </Link>
    </li>
  );
}
