import { Edit3, MessageSquare, ThumbsDown, ThumbsUp } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { ReviewInteractionState } from '@/content/mock/review-detail';

export function BottomActionBar({
  interactionState,
  metrics,
  onComment,
  onDislike,
  onLike,
}: {
  interactionState: ReviewInteractionState;
  metrics: { likes: number; dislikes: number; commentsCount: number };
  onComment: () => void;
  onDislike: () => void;
  onLike: () => void;
}) {
  const copy = appCopy.reviewDetailPage;
  const liked = interactionState === 'liked';
  const disliked = interactionState === 'disliked';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md">
      <div className="pointer-events-auto border-t border-sy-border bg-sy-bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <button
            aria-label={copy.bottomBar.inputAriaLabel}
            className="flex h-10 flex-1 items-center rounded-sy-full bg-sy-bg px-4 text-left text-[13px] text-sy-text-placeholder transition-colors active:bg-sy-primary-light"
            onClick={onComment}
            type="button"
          >
            <Edit3 aria-hidden="true" className="mr-1.5 size-4" />
            {copy.comments.inputPlaceholder}
          </button>

          <div className="flex items-center gap-3 text-sy-text-secondary">
            <button
              aria-label={copy.bottomBar.likeAriaLabel}
              aria-pressed={liked}
              className={`flex min-w-8 items-center gap-1.5 font-medium ${
                liked ? 'text-sy-primary' : ''
              }`}
              onClick={onLike}
              type="button"
            >
              <ThumbsUp aria-hidden="true" className={`size-5 ${liked ? 'fill-current' : ''}`} />
              <span className="text-[13px]">{metrics.likes}</span>
            </button>

            <button
              aria-label={copy.bottomBar.dislikeAriaLabel}
              aria-pressed={disliked}
              className={`flex min-w-8 items-center gap-1.5 ${disliked ? 'text-sy-primary' : ''}`}
              onClick={onDislike}
              type="button"
            >
              <ThumbsDown
                aria-hidden="true"
                className={`size-5 ${disliked ? 'fill-current' : ''}`}
              />
              <span className="text-[13px]">{metrics.dislikes}</span>
            </button>

            <button
              aria-label={copy.bottomBar.commentAriaLabel}
              className="flex min-w-8 items-center gap-1.5 font-medium"
              onClick={onComment}
              type="button"
            >
              <MessageSquare aria-hidden="true" className="size-5" />
              <span className="text-[13px]">{metrics.commentsCount}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
