'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Toast } from 'antd-mobile';
import { BadgeCheck, ImageOff, MessageCircle, Star, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ReviewFeedItem } from '@/content/mock/mobile-home';
import { voteReview } from '@/libs/api/review-detail';
import { syncReviewCachesAfterAuthoritativeVote } from '@/libs/query/review-cache';
import {
  canStartHomeReviewLikeRequest,
  resolveHomeReviewLikeStateFromVoteResult,
} from './home-review-card-interaction';
import { useReviewInteractionGuard } from './useReviewInteractionGuard';

export function HomeReviewCard(props: {
  item: ReviewFeedItem;
  footerExtraAction?: React.ReactNode;
}) {
  const copy = appCopy.homePage.feed;
  const { item, footerExtraAction } = props;
  const queryClient = useQueryClient();
  const { notifyLoginRequired, dialogElement, router } = useReviewInteractionGuard();
  const [isLiked, setIsLiked] = useState(item.interactionState === 'liked');
  const [localLikeCount, setLocalLikeCount] = useState(item.likeCount);
  const [isLiking, setIsLiking] = useState(false);
  const isLikingRef = useRef(false);
  const [authorAvatarFailed, setAuthorAvatarFailed] = useState(false);
  const [storeThumbFailed, setStoreThumbFailed] = useState(false);

  const handleLike = () => {
    if (!canStartHomeReviewLikeRequest(isLikingRef.current)) {
      return;
    }

    notifyLoginRequired(async () => {
      const prevLiked = isLiked;
      const newLiked = !prevLiked;

      isLikingRef.current = true;
      setIsLiking(true);
      setIsLiked(newLiked);
      setLocalLikeCount((prev) => (newLiked ? prev + 1 : prev - 1));

      try {
        const result = await voteReview(item.id, 'like');
        if (!result.ok) {
          setIsLiked(prevLiked);
          setLocalLikeCount((prev) => (prevLiked ? prev + 1 : prev - 1));
          Toast.show({ icon: 'fail', content: result.error.message });
          return;
        }
        const nextState = resolveHomeReviewLikeStateFromVoteResult(result.data);
        setIsLiked(nextState.isLiked);
        setLocalLikeCount(nextState.likeCount);
        await syncReviewCachesAfterAuthoritativeVote(queryClient, item.id, result.data);
      } catch {
        setIsLiked(prevLiked);
        setLocalLikeCount((prev) => (prevLiked ? prev + 1 : prev - 1));
      } finally {
        isLikingRef.current = false;
        setIsLiking(false);
      }
    });
  };

  const handleComment = () => {
    router.push(`/review/${item.id}#comments`);
  };

  return (
    <>
      <article className="rounded-sy-lg bg-sy-bg-card px-4 pt-4 pb-2 shadow-sy-sm">
        <Link className="block" href={`/review/${item.id}`}>
          <header className="flex items-start gap-3">
            <div className="bg-sy-bg-secondary relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border">
              {!item.storeThumb || storeThumbFailed ? (
                <ImageOff
                  className="size-5 text-sy-text-placeholder opacity-60"
                  strokeWidth={1.5}
                />
              ) : (
                <Image
                  alt={copy.storeThumbAltTemplate(item.storeName)}
                  className="object-cover"
                  fill
                  onError={() => {
                    setStoreThumbFailed(true);
                  }}
                  sizes="64px"
                  src={item.storeThumb}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <h3 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-sy-text">
                  {item.storeName}
                </h3>
                <p
                  aria-label={copy.ratingAriaLabel(item.rating)}
                  className="flex shrink-0 items-center justify-end gap-0.5 text-sm font-semibold text-sy-primary"
                >
                  <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
                  {item.rating.toFixed(1)}
                </p>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-sy-text-secondary">
                {item.verified ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-sy-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-sy-success">
                    <BadgeCheck aria-hidden="true" className="size-3" strokeWidth={2.4} />
                    {copy.verifiedLabel}
                  </span>
                ) : null}
                <span>{copy.pricePerPersonTemplate(item.pricePerPerson)}</span>
              </p>
              {item.keyTags.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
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
          </header>
        </Link>

        <Link className="block" href={`/review/${item.id}`}>
          <p className="mt-4 line-clamp-2 text-[13px] leading-6 text-sy-text">{item.body}</p>
        </Link>

        {item.images.length > 0 ? (
          <ul className="mt-3 grid grid-cols-3 gap-1.5">
            {item.images.map((image, index) => (
              <li
                className="relative aspect-[4/3] overflow-hidden rounded-sy-md bg-sy-primary-light"
                key={`${image.src}-${index}`}
              >
                <Link
                  aria-label={copy.imageAltTemplate(item.storeName, index + 1)}
                  className="absolute inset-0 block h-full w-full active:opacity-90"
                  href={`/review/${item.id}`}
                >
                  <Image
                    alt={copy.imageAltTemplate(item.storeName, index + 1)}
                    className="object-cover"
                    fill
                    sizes="(max-width: 448px) 30vw, 130px"
                    src={image.src}
                  />
                </Link>
                {image.badge ? (
                  <span className="pointer-events-none absolute bottom-1 left-1 inline-flex items-center rounded-sy-full bg-sy-primary px-1.5 py-0.5 text-[10px] font-medium text-sy-primary-foreground">
                    {image.badge}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <footer className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative size-8 shrink-0 overflow-hidden rounded-sy-full bg-sy-primary-light">
              {authorAvatarFailed ? (
                <span className="flex size-full items-center justify-center text-xs text-sy-text-secondary">
                  {item.author.name.slice(0, 1)}
                </span>
              ) : (
                <Image
                  alt={item.author.name}
                  className="object-cover"
                  fill
                  onError={() => {
                    setAuthorAvatarFailed(true);
                  }}
                  sizes="32px"
                  src={item.author.avatar}
                />
              )}
            </div>
            <div className="flex min-w-0 items-center gap-2 leading-none">
              <span className="truncate text-[13px] text-sy-text">{item.author.name}</span>
              <span className="shrink-0 text-xs text-sy-text-placeholder">{item.publishedAt}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs text-sy-text-secondary">
            <button
              aria-label={copy.interactions.likeAriaLabel(localLikeCount)}
              aria-pressed={isLiked}
              disabled={isLiking}
              className={`inline-flex items-center gap-1 transition-colors ${
                isLiked ? 'text-sy-primary' : 'hover:text-sy-primary'
              }`}
              onClick={handleLike}
              type="button"
            >
              <ThumbsUp
                aria-hidden="true"
                className={`size-4 ${isLiked ? 'fill-sy-primary text-sy-primary' : ''}`}
                strokeWidth={1.8}
              />
              {localLikeCount}
            </button>
            <button
              aria-label={copy.interactions.commentAriaLabel(item.commentCount)}
              className="inline-flex items-center gap-1 transition-colors hover:text-sy-primary"
              onClick={handleComment}
              type="button"
            >
              <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {item.commentCount}
            </button>
            {footerExtraAction}
          </div>
        </footer>
      </article>
      {dialogElement}
    </>
  );
}
