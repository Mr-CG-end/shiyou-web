import { Eye, MessageSquare, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';
import type { MOCK_REVIEW_RANKING_DATA } from '@/content/mock/ranking';
import { RankingCardShell, RankingMedia } from './RankingCardParts';

type ReviewRanking = (typeof MOCK_REVIEW_RANKING_DATA)[number];

type ReviewRankingCardProps = {
  review: ReviewRanking;
};

const copy = appCopy.rankingPage;

export function ReviewRankingCard({ review }: ReviewRankingCardProps) {
  return (
    <RankingCardShell
      ariaLabel={copy.enterReviewAriaLabel(review.storeName)}
      href={`/review/${review.id}`}
      media={
        <RankingMedia alt={copy.reviewCoverAltTemplate(review.storeName)} src={review.coverUrl} />
      }
      rank={review.rank}
      score={review.finalScore}
    >
      <div className="min-w-0">
        <h3 className="truncate pr-1 text-sm font-bold text-sy-text">{review.storeName}</h3>

        <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <div className="relative size-4 shrink-0 overflow-hidden rounded-sy-full bg-sy-border">
            <Image
              alt={copy.reviewAuthorAltTemplate(review.author.name)}
              className="object-cover"
              fill
              sizes="16px"
              src={review.author.avatarUrl}
            />
          </div>
          <span className="min-w-0 truncate text-[11px] font-medium text-sy-text-secondary">
            {review.author.name}
          </span>
          <span className="shrink-0 text-[10px] text-sy-text-placeholder">{review.timeAgo}</span>
          {review.verified ? (
            <span className="shrink-0 rounded-sy-full bg-sy-success-light px-1.5 py-0.5 text-[10px] text-sy-success">
              {copy.verifiedLabel}
            </span>
          ) : null}
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-snug text-sy-text-secondary">
          {review.summary}
        </p>

        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-sy-text-placeholder">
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
      </div>
    </RankingCardShell>
  );
}
