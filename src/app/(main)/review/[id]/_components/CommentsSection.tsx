'use client';

import { ThumbsUp, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ReviewComment } from '@/content/mock/review-detail';

type ReplyTarget = {
  parentCommentId: string;
  replyToName: string;
};

function CommentAvatar({ isReply, name, src }: { isReply: boolean; name: string; src?: string }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <div
      className={`relative ${
        isReply ? 'size-6' : 'size-8'
      } shrink-0 overflow-hidden rounded-sy-full bg-sy-border`}
    >
      {src && !avatarFailed ? (
        <Image
          alt={appCopy.reviewDetailPage.author.avatarAltTemplate(name)}
          className="object-cover"
          fill
          onError={() => {
            setAvatarFailed(true);
          }}
          sizes={isReply ? '24px' : '32px'}
          src={src}
        />
      ) : (
        <span className="flex size-full items-center justify-center text-[10px] text-sy-text-secondary">
          {name.slice(0, 1)}
        </span>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  currentUserId,
  isReply = false,
  onDelete,
  onReply,
  onToggleLike,
  parentCommentId,
}: {
  comment: ReviewComment;
  currentUserId: string;
  isReply?: boolean;
  onDelete: (commentId: string) => void;
  onReply: (target: ReplyTarget) => void;
  onToggleLike: (commentId: string) => void;
  parentCommentId: string;
}) {
  const copy = appCopy.reviewDetailPage.comments;
  const [expanded, setExpanded] = useState(false);
  const replies = comment.replies ?? [];
  const visibleReplies = expanded ? replies : replies.slice(0, 2);
  const hiddenReplyCount = Math.max(replies.length - 2, 0);

  return (
    <div className={`flex items-start gap-2.5 ${isReply ? 'mt-3 mb-1' : 'mb-5'}`}>
      <CommentAvatar isReply={isReply} name={comment.author.name} src={comment.author.avatarUrl} />

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className={`font-bold text-sy-text ${isReply ? 'text-xs' : 'text-[13px]'}`}>
              {comment.author.name}
            </span>
            <span className="shrink-0 text-[10px] text-sy-text-placeholder">{comment.timeAgo}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {comment.author.id === currentUserId && currentUserId.length > 0 && (
              <button
                aria-label={appCopy.profilePage.reviewsPage.deleteAction}
                className="p-1 text-sy-text-placeholder transition-opacity hover:text-sy-error active:opacity-75"
                onClick={() => {
                  onDelete(comment.id);
                }}
                type="button"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
              </button>
            )}
            <button
              aria-label={copy.likeAriaLabel(comment.author.name)}
              aria-pressed={comment.isLiked ?? false}
              className={`flex items-center gap-1 text-xs ${
                comment.isLiked ? 'text-sy-primary' : 'text-sy-text-placeholder'
              }`}
              onClick={() => {
                onToggleLike(comment.id);
              }}
              type="button"
            >
              <ThumbsUp
                aria-hidden="true"
                className={`size-3.5 ${comment.isLiked ? 'fill-current' : ''}`}
              />
              <span>{comment.likes}</span>
            </button>
          </div>
        </div>

        <div className={`leading-relaxed text-sy-text ${isReply ? 'text-xs' : 'text-[14px]'}`}>
          {comment.replyTo ? (
            <span className="mr-1 text-sy-primary">{copy.replyToTemplate(comment.replyTo)}</span>
          ) : null}
          {comment.content}
        </div>

        <button
          aria-label={copy.replyAriaLabel(comment.author.name)}
          className="mt-1 text-[11px] font-medium text-sy-text-placeholder"
          onClick={() => {
            onReply({ parentCommentId, replyToName: comment.author.name });
          }}
          type="button"
        >
          {copy.replyPrefix}
        </button>

        {!isReply && replies.length > 0 ? (
          <div className="mt-2.5 rounded-sy-lg bg-sy-bg p-3">
            {visibleReplies.map((reply) => (
              <CommentItem
                comment={reply}
                currentUserId={currentUserId}
                isReply={true}
                key={reply.id}
                onDelete={onDelete}
                onReply={onReply}
                onToggleLike={onToggleLike}
                parentCommentId={comment.id}
              />
            ))}
            {hiddenReplyCount > 0 ? (
              <button
                className="mt-1 text-[11px] font-medium text-sy-primary"
                onClick={() => {
                  setExpanded((current) => !current);
                }}
                type="button"
              >
                {expanded ? copy.collapseReplies : copy.expandRepliesTemplate(hiddenReplyCount)}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CommentsLoadMoreControl({
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: {
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: boolean;
  onLoadMore: () => void;
}) {
  const copy = appCopy.reviewDetailPage.comments;

  if (isLoadingMore) {
    return <p className="text-xs text-sy-text-placeholder">{copy.loadingMore}</p>;
  }

  if (loadMoreError) {
    return (
      <button
        className="rounded-sy-full bg-sy-primary-light px-4 py-1.5 text-xs font-medium text-sy-primary active:opacity-70"
        onClick={onLoadMore}
        type="button"
      >
        {copy.loadMoreError}
      </button>
    );
  }

  if (!hasMore) {
    return null;
  }

  return (
    <button
      className="rounded-sy-full bg-sy-primary-light px-4 py-1.5 text-xs font-medium text-sy-primary active:opacity-70"
      onClick={onLoadMore}
      type="button"
    >
      {copy.loadMore}
    </button>
  );
}

export function CommentsSection({
  comments,
  commentsCount,
  currentUserId,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onDeleteComment,
  onLoadMore,
  onReply,
  onToggleCommentLike,
}: {
  comments: ReviewComment[];
  commentsCount: number;
  currentUserId: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: boolean;
  onDeleteComment: (commentId: string) => void;
  onLoadMore: () => void;
  onReply: (target: ReplyTarget) => void;
  onToggleCommentLike: (commentId: string) => void;
}) {
  const copy = appCopy.reviewDetailPage.comments;
  const shouldShowUnavailableState = comments.length === 0 && commentsCount > 0;

  return (
    <div className="m-3 mt-0 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="mb-5 border-b border-sy-border pb-3">
        <h3 className="text-[15px] font-bold text-sy-text">{copy.titleTemplate(commentsCount)}</h3>
      </div>

      <div className="flex flex-col">
        {comments.map((comment) => (
          <CommentItem
            comment={comment}
            currentUserId={currentUserId}
            key={comment.id}
            onDelete={onDeleteComment}
            onReply={onReply}
            onToggleLike={onToggleCommentLike}
            parentCommentId={comment.id}
          />
        ))}
        {comments.length === 0 ? (
          <div className="py-8 text-center">
            <div className="text-sm font-medium text-sy-text-secondary">
              {shouldShowUnavailableState ? copy.unavailableTitle : copy.emptyTitle}
            </div>
            <div className="mt-1 text-xs text-sy-text-placeholder">
              {shouldShowUnavailableState ? copy.unavailableDescription : copy.emptyDescription}
            </div>
          </div>
        ) : null}
        {comments.length > 0 ? (
          <div className="pt-1 text-center">
            <CommentsLoadMoreControl
              hasMore={hasMore}
              isLoadingMore={isLoadingMore}
              loadMoreError={loadMoreError}
              onLoadMore={onLoadMore}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type { ReplyTarget };
