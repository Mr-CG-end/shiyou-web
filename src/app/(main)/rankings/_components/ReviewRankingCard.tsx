import { ChevronRight, Eye, Flame, MessageSquare, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { MOCK_REVIEW_RANKING_DATA } from '@/content/mock/ranking';
import { RankBadge } from './RankBadge';

type ReviewRanking = (typeof MOCK_REVIEW_RANKING_DATA)[number];

type ReviewRankingCardProps = {
  review: ReviewRanking;
};

const copy = appCopy.rankingPage;

export function ReviewRankingCard({ review }: ReviewRankingCardProps) {
  return (
    <Link
      aria-label={copy.enterReviewAriaLabel(review.storeName)}
      className="relative block rounded-sy-xl bg-sy-bg-card p-3.5 pt-5 text-sm shadow-sy-sm ring-1 ring-sy-border transition-colors hover:bg-sy-primary-light/40"
      href={`/review/${review.id}`}
    >
      <div className="absolute top-2 left-2.5 z-10">
        <RankBadge rank={review.rank} />
      </div>

      <div className="mb-2.5 ml-7 flex items-start justify-between">
        <h3 className="max-w-[190px] truncate text-sm font-bold text-sy-text">
          {review.storeName}
        </h3>
        <div
          aria-label={copy.finalScoreAriaLabel(review.finalScore)}
          className="flex items-center gap-0.5 font-bold text-sy-primary"
        >
          <Flame aria-hidden="true" className="size-3" strokeWidth={2} />
          <span>{review.finalScore}</span>
        </div>
      </div>

      <div className="mb-2.5 flex items-center gap-1.5">
        <div className="relative size-4 overflow-hidden rounded-sy-full bg-sy-border">
          <Image
            alt={copy.reviewAuthorAltTemplate(review.author.name)}
            className="object-cover"
            fill
            sizes="16px"
            src={review.author.avatarUrl}
          />
        </div>
        <span className="text-[11px] font-medium text-sy-text-secondary">{review.author.name}</span>
        <span className="ml-1 text-[10px] text-sy-text-placeholder">{review.timeAgo}</span>
        {review.verified ? (
          <span className="ml-auto rounded-sy-full bg-emerald-50 px-2 py-0.5 text-[10px] text-sy-success">
            {copy.verifiedLabel}
          </span>
        ) : null}
      </div>

      <div className="mb-2.5 flex gap-2">
        <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-sy-md bg-sy-border">
          <Image
            alt={copy.reviewCoverAltTemplate(review.storeName)}
            className="object-cover"
            fill
            sizes="72px"
            src={review.coverUrl}
          />
        </div>
        <p className="line-clamp-3 text-xs leading-relaxed text-sy-text-secondary">
          {review.summary}
        </p>
      </div>

      <div className="flex items-center gap-4 text-[11px] text-sy-text-placeholder">
        <span aria-label={copy.likesAriaLabel(review.likes)} className="flex items-center gap-1">
          <ThumbsUp aria-hidden="true" className="size-3" strokeWidth={2} />
          {review.likes}
        </span>
        <span
          aria-label={copy.commentsAriaLabel(review.comments)}
          className="flex items-center gap-1"
        >
          <MessageSquare aria-hidden="true" className="size-3" strokeWidth={2} />
          {review.comments}
        </span>
        <span aria-label={copy.viewsAriaLabel(review.views)} className="flex items-center gap-1">
          <Eye aria-hidden="true" className="size-3" strokeWidth={2} />
          {review.views}
        </span>
      </div>

      <ChevronRight
        aria-hidden="true"
        className="absolute top-1/2 right-1 size-4 -translate-y-1/2 text-sy-text-placeholder"
        strokeWidth={2}
      />
    </Link>
  );
}
