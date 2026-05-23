'use client';

import { BadgeCheck, BookmarkPlus, Heart, MessageCircle, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ReviewFeedItem } from '@/content/mock/mobile-home';
import { useReviewInteractionGuard } from './useReviewInteractionGuard';

const TAG_BG_CLASSES: Record<string, string> = {
  大一: 'bg-sy-tag-bg-junior text-sy-tag-text-junior',
  大二: 'bg-sy-tag-bg-junior text-sy-tag-text-junior',
  大三: 'bg-sy-tag-bg-senior text-sy-tag-text-senior',
  大四: 'bg-sy-tag-bg-senior text-sy-tag-text-senior',
};

export function HomeReviewCard(props: { item: ReviewFeedItem }) {
  const copy = appCopy.homePage.feed;
  const interactionCopy = appCopy.reviewInteraction;
  const { item } = props;
  const authorTagClass = item.author.tag ? TAG_BG_CLASSES[item.author.tag] : undefined;
  const { notifyLoginRequired } = useReviewInteractionGuard();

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
            {item.keyTags.length > 0 ? (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {item.keyTags.slice(0, 2).map((tag) => (
                  <li
                    aria-label={copy.keyTagAriaLabel(tag)}
                    className="inline-flex items-center rounded-sy-sm bg-sy-primary-light px-1.5 py-0.5 text-[10px] font-medium text-sy-primary"
                    key={tag}
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}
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
                {image.badge ? (
                  <span className="absolute bottom-1 left-1 inline-flex items-center rounded-sy-full bg-sy-primary px-1.5 py-0.5 text-[10px] font-medium text-sy-primary-foreground">
                    {image.badge}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </Link>

      <footer className="mt-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative size-7 shrink-0 overflow-hidden rounded-sy-full bg-sy-primary-light">
            <Image
              alt={item.author.name}
              className="object-cover"
              fill
              sizes="28px"
              src={item.author.avatar}
            />
          </div>
          <span className="truncate text-[13px] text-sy-text">{item.author.name}</span>
          {item.author.tag ? (
            <span
              className={`shrink-0 rounded-sy-sm px-1.5 py-0.5 text-[10px] font-medium ${
                authorTagClass ?? 'bg-sy-primary-light text-sy-primary'
              }`}
            >
              {item.author.tag}
            </span>
          ) : null}
          <span className="shrink-0 text-xs text-sy-text-placeholder">{item.publishedAt}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-sy-text-secondary">
          <button
            aria-label={copy.interactions.likeAriaLabel(item.likeCount)}
            className="inline-flex items-center gap-1 transition-colors hover:text-sy-primary"
            onClick={notifyLoginRequired}
            type="button"
          >
            <Heart aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {item.likeCount}
          </button>
          <button
            aria-label={copy.interactions.commentAriaLabel(item.commentCount)}
            className="inline-flex items-center gap-1 transition-colors hover:text-sy-primary"
            onClick={notifyLoginRequired}
            type="button"
          >
            <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {item.commentCount}
          </button>
          <button
            aria-label={interactionCopy.saveAction}
            className="inline-flex items-center gap-1 transition-colors hover:text-sy-primary"
            onClick={notifyLoginRequired}
            type="button"
          >
            <BookmarkPlus aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {copy.interactions.save}
          </button>
        </div>
      </footer>
    </article>
  );
}
