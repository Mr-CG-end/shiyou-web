'use client';

import { BadgeCheck, Heart, MessageCircle, Star, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ReviewFeedItem } from '@/content/mock/mobile-home';

export function MyReviewCard(props: { item: ReviewFeedItem; onDelete: (id: string) => void }) {
  const copy = appCopy.homePage.feed;
  const reviewsCopy = appCopy.profilePage.reviewsPage;
  const { item } = props;

  return (
    <article className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <Link className="block" href={`/review/${item.id}`}>
        <header className="flex items-start gap-3">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-sy-md bg-sy-primary-light">
            <Image
              alt={`${item.storeName} 店铺缩略图`}
              className="object-cover"
              fill
              sizes="48px"
              src={item.storeThumb}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[15px] font-semibold text-sy-text">{item.storeName}</h3>
              {item.verified ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-sy-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-sy-success">
                  <BadgeCheck aria-hidden="true" className="size-3" strokeWidth={2.4} />
                  {copy.verifiedLabel}
                </span>
              ) : null}
            </div>
            <p className="mt-1 flex items-center gap-2 text-xs text-sy-text-secondary">
              <span>{item.storeType}</span>
              <span aria-hidden="true">|</span>
              <span>{copy.distanceTemplate(item.distanceMeters)}</span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p
              aria-label={copy.ratingAriaLabel(item.rating)}
              className="flex items-center justify-end gap-0.5 text-sm font-semibold text-sy-primary"
            >
              <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
              {item.rating.toFixed(1)}
            </p>
            <p className="text-xs text-sy-text-secondary">
              {copy.pricePerPersonTemplate(item.pricePerPerson)}
            </p>
          </div>
        </header>

        <p className="mt-3 line-clamp-2 text-[13px] leading-6 text-sy-text">{item.body}</p>

        {item.images.length > 0 ? (
          <ul className="mt-3 grid grid-cols-3 gap-1.5">
            {item.images.map((image, index) => (
              <li
                className="relative aspect-square overflow-hidden rounded-sy-md bg-sy-primary-light"
                key={image.src}
              >
                <Image
                  alt={copy.imageAltTemplate(item.storeName, index + 1)}
                  className="object-cover"
                  fill
                  sizes="(max-width: 448px) 30vw, 130px"
                  src={image.src}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </Link>

      <footer className="mt-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3 text-xs text-sy-text-secondary">
          <span className="shrink-0">{item.publishedAt}</span>
          <span
            aria-label={copy.interactions.likeAriaLabel(item.likeCount)}
            className="inline-flex items-center gap-1"
          >
            <Heart aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {item.likeCount}
          </span>
          <span
            aria-label={copy.interactions.commentAriaLabel(item.commentCount)}
            className="inline-flex items-center gap-1"
          >
            <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {item.commentCount}
          </span>
        </div>
        <button
          className="inline-flex shrink-0 items-center gap-1 rounded-sy-full bg-rose-50 px-3 py-1.5 text-xs text-rose-500 transition-colors active:bg-rose-100"
          onClick={() => {
            props.onDelete(item.id);
          }}
          type="button"
        >
          <Trash2 aria-hidden="true" className="size-3.5" strokeWidth={2} />
          {reviewsCopy.deleteAction}
        </button>
      </footer>
    </article>
  );
}
