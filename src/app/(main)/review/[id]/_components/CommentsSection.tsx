'use client';

import { ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ReviewComment } from '@/content/mock/review-detail';

type ReplyTarget = {
  parentCommentId: string;
  replyToName: string;
};

function CommentItem({
  comment,
  isReply = false,
  onReply,
  onToggleLike,
  parentCommentId,
}: {
  comment: ReviewComment;
  isReply?: boolean;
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
      <div
        className={`relative ${
          isReply ? 'size-6' : 'size-8'
        } shrink-0 overflow-hidden rounded-sy-full bg-sy-border`}
      >
        {comment.author.avatarUrl ? (
          <Image
            alt={appCopy.reviewDetailPage.author.avatarAltTemplate(comment.author.name)}
            className="object-cover"
            fill
            sizes={isReply ? '24px' : '32px'}
            src={comment.author.avatarUrl}
          />
        ) : (
          <span className="flex size-full items-center justify-center text-[10px] text-sy-text-secondary">
            {comment.author.name.slice(0, 1)}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className={`font-bold text-sy-text ${isReply ? 'text-xs' : 'text-[13px]'}`}>
              {comment.author.name}
            </span>
            {comment.author.tag ? (
              <span className="rounded-sy-sm bg-sy-brand-bg px-1 py-[1px] text-[9px] font-medium text-sy-warning">
                {comment.author.tag}
              </span>
            ) : null}
            <span className="shrink-0 text-[10px] text-sy-text-placeholder">{comment.timeAgo}</span>
          </div>
          <button
            aria-label={copy.likeAriaLabel(comment.author.name)}
            aria-pressed={comment.isLiked ?? false}
            className={`flex shrink-0 items-center gap-1 text-xs ${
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
                isReply={true}
                key={reply.id}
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

export function CommentsSection({
  comments,
  commentsCount,
  onReply,
  onToggleCommentLike,
}: {
  comments: ReviewComment[];
  commentsCount: number;
  onReply: (target: ReplyTarget) => void;
  onToggleCommentLike: (commentId: string) => void;
}) {
  const copy = appCopy.reviewDetailPage.comments;
  const [sort, setSort] = useState<'hot' | 'new'>('hot');
  const visibleComments =
    sort === 'hot'
      ? comments.toSorted((left, right) => right.likes - left.likes)
      : comments.toReversed();

  return (
    <div className="m-3 mt-0 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="mb-5 flex items-center justify-between border-b border-sy-border pb-3">
        <h3 className="text-[15px] font-bold text-sy-text">{copy.titleTemplate(commentsCount)}</h3>
        <div className="flex items-center gap-3 text-xs">
          <button
            className={sort === 'hot' ? 'font-bold text-sy-primary' : 'text-sy-text-placeholder'}
            onClick={() => {
              setSort('hot');
            }}
            type="button"
          >
            {copy.tabHot}
          </button>
          <button
            className={sort === 'new' ? 'font-bold text-sy-primary' : 'text-sy-text-placeholder'}
            onClick={() => {
              setSort('new');
            }}
            type="button"
          >
            {copy.tabNew}
          </button>
        </div>
      </div>

      <div className="flex flex-col">
        {visibleComments.map((comment) => (
          <CommentItem
            comment={comment}
            key={comment.id}
            onReply={onReply}
            onToggleLike={onToggleCommentLike}
            parentCommentId={comment.id}
          />
        ))}
        {comments.length === 0 ? (
          <div className="py-8 text-center">
            <div className="text-sm font-medium text-sy-text-secondary">{copy.emptyTitle}</div>
            <div className="mt-1 text-xs text-sy-text-placeholder">{copy.emptyDescription}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type { ReplyTarget };
