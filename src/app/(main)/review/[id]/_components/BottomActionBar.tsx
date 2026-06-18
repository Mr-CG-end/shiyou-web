import { Edit3, MessageSquare, ThumbsUp } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { ReviewInteractionState } from '@/types/review-detail';

export function BottomActionBar({
  interactionState,
  likeDisabled = false,
  hidden = false,
  metrics,
  onComment,
  onLike,
}: {
  interactionState: ReviewInteractionState;
  likeDisabled?: boolean;
  hidden?: boolean;
  metrics: { likes: number; commentsCount: number };
  onComment: () => void;
  onLike: () => void;
}) {
  const copy = appCopy.reviewDetailPage;
  const liked = interactionState === 'liked';

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md transition-opacity duration-200 ${
        hidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`${
          hidden ? 'pointer-events-none' : 'pointer-events-auto'
        } border-t border-sy-border bg-sy-bg-card pb-[env(safe-area-inset-bottom)]`}
      >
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
              disabled={likeDisabled}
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
