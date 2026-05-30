'use client';

import { ActionSheet, Modal, NavBar, Popup, Toast } from 'antd-mobile';
import { MoreHorizontal, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewInteractionState,
  ReviewViewerRole,
} from '@/content/mock/review-detail';
import {
  voteReview,
  publishComment,
  publishReply,
  toggleCommentLike,
  deleteComment,
  reportReview,
  deleteReview,
} from '@/libs/api/review-detail';
import { GuestLoginSheet } from '../../../_components/GuestLoginSheet';
import { BottomActionBar } from './BottomActionBar';
import type { ReplyTarget } from './CommentsSection';
import { CommentsSection } from './CommentsSection';
import { ErrorState } from './ErrorState';
import { ReviewBody } from './ReviewBody';
import { StoreSummaryCard } from './StoreSummaryCard';

export type ReviewDetailStatus = 'normal' | 'loading' | 'empty' | 'error';

export type ReviewDetailSheet = 'login' | 'report' | 'delete';

const REPORT_OPTION_KEYS = ['falseContent', 'spam', 'abuse', 'inappropriateImg', 'other'] as const;
const COMMENT_MAX_LENGTH = 200;

type ComposerMode =
  | {
      type: 'comment';
    }
  | {
      parentCommentId: string;
      replyToName: string;
      type: 'reply';
    };

function updateCommentLike(comments: ReviewComment[], commentId: string): ReviewComment[] {
  return comments.map((comment) => {
    if (comment.id === commentId) {
      const isLiked = comment.isLiked ?? false;
      return {
        ...comment,
        isLiked: !isLiked,
        likes: Math.max(0, comment.likes + (isLiked ? -1 : 1)),
      };
    }

    if (comment.replies) {
      return {
        ...comment,
        replies: updateCommentLike(comment.replies, commentId),
      };
    }

    return comment;
  });
}

function appendReply(
  comments: ReviewComment[],
  parentCommentId: string,
  reply: ReviewComment,
): ReviewComment[] {
  return comments.map((comment) => {
    if (comment.id === parentCommentId) {
      return {
        ...comment,
        replies: [...(comment.replies ?? []), reply],
      };
    }

    return comment;
  });
}

function ReviewDetailSkeleton() {
  return (
    <div aria-label={appCopy.reviewDetailPage.states.loadingAriaLabel} className="p-3">
      <div className="mb-3 h-20 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <div className="flex gap-3 p-3">
          <div className="size-14 rounded-sy-md bg-sy-border" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-3/5 rounded-sy-full bg-sy-border" />
            <div className="h-3 w-4/5 rounded-sy-full bg-sy-border" />
            <div className="h-3 w-2/5 rounded-sy-full bg-sy-border" />
          </div>
        </div>
      </div>
      <div className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
        <div className="mb-4 flex items-center gap-2">
          <div className="size-10 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-28 rounded-sy-full bg-sy-border" />
        </div>
        <div className="space-y-2">
          <div className="h-4 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-11/12 rounded-sy-full bg-sy-border" />
          <div className="h-4 w-3/5 rounded-sy-full bg-sy-border" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
          <div className="aspect-square rounded-sy-lg bg-sy-border" />
        </div>
      </div>
    </div>
  );
}

export function ReviewDetailClient({
  initialData,
  initialSheet,
  reviewId,
  status,
  viewerRole,
}: {
  reviewId: string;
  initialData?: ReviewDetailData;
  initialSheet?: ReviewDetailSheet;
  status: ReviewDetailStatus;
  viewerRole: ReviewViewerRole;
}) {
  const router = useRouter();
  const copy = appCopy.reviewDetailPage;
  const reviewReturnTo = `/review/${reviewId}`;
  const [data, setData] = useState<ReviewDetailData | undefined>(initialData);
  const [pageStatus, setPageStatus] = useState<ReviewDetailStatus>(status);
  const [activeSheet, setActiveSheet] = useState<ReviewDetailSheet | undefined>(initialSheet);
  const [composerMode, setComposerMode] = useState<ComposerMode | undefined>();
  const [composerText, setComposerText] = useState('');
  const [composerError, setComposerError] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [selectedReportReason, setSelectedReportReason] =
    useState<(typeof REPORT_OPTION_KEYS)[number]>('falseContent');
  const [reportDetail, setReportDetail] = useState('');
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
  const [activeCommentDeleteVisible, setActiveCommentDeleteVisible] = useState(false);

  const closeSheet = () => {
    setActiveSheet(undefined);
  };

  const openLoginGuide = () => {
    setActiveSheet('login');
  };

  const ensureAuthenticated = () => {
    if (viewerRole === 'guest') {
      openLoginGuide();
      return false;
    }
    return true;
  };

  const openCommentComposer = () => {
    if (!ensureAuthenticated()) {
      return;
    }
    setComposerMode({ type: 'comment' });
    setComposerText('');
    setComposerError('');
  };

  const openReplyComposer = (target: ReplyTarget) => {
    if (!ensureAuthenticated()) {
      return;
    }
    setComposerMode({
      parentCommentId: target.parentCommentId,
      replyToName: target.replyToName,
      type: 'reply',
    });
    setComposerText('');
    setComposerError('');
  };

  const closeComposer = () => {
    setComposerMode(undefined);
    setComposerText('');
    setComposerError('');
    setIsSubmittingComment(false);
  };

  const handleReviewVote = async (nextState: Exclude<ReviewInteractionState, 'none'>) => {
    if (!ensureAuthenticated() || !data) {
      return;
    }

    const currentState = data.interactionState ?? 'none';
    const willCancel = currentState === nextState;
    const updatedState: ReviewInteractionState = willCancel ? 'none' : nextState;

    setData((current) => {
      if (!current) {
        return current;
      }

      const likes =
        current.metrics.likes +
        (currentState === 'liked' ? -1 : 0) +
        (updatedState === 'liked' ? 1 : 0);
      const dislikes =
        current.metrics.dislikes +
        (currentState === 'disliked' ? -1 : 0) +
        (updatedState === 'disliked' ? 1 : 0);

      return {
        ...current,
        interactionState: updatedState,
        metrics: {
          ...current.metrics,
          dislikes: Math.max(0, dislikes),
          likes: Math.max(0, likes),
        },
      };
    });

    const action = nextState === 'liked' ? 'like' : 'dislike';
    const result = await voteReview(reviewId, action);

    if (!result.ok) {
      setData((current) => {
        if (!current) {
          return current;
        }

        const likes =
          current.metrics.likes +
          (updatedState === 'liked' ? -1 : 0) +
          (currentState === 'liked' ? 1 : 0);
        const dislikes =
          current.metrics.dislikes +
          (updatedState === 'disliked' ? -1 : 0) +
          (currentState === 'disliked' ? 1 : 0);

        return {
          ...current,
          interactionState: currentState,
          metrics: {
            ...current.metrics,
            dislikes: Math.max(0, dislikes),
            likes: Math.max(0, likes),
          },
        };
      });
      Toast.show({ content: copy.actionPendingToast });
      return;
    }

    const updatedData = result.data;
    setData((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        interactionState: updatedData.interactionState,
        metrics: {
          ...current.metrics,
          likes: updatedData.likes,
          dislikes: updatedData.dislikes,
        },
      };
    });

    if (nextState === 'liked') {
      Toast.show({ content: willCancel ? copy.reviewUnlikedToast : copy.reviewLikedToast });
      return;
    }

    Toast.show({ content: willCancel ? copy.reviewUndislikedToast : copy.reviewDislikedToast });
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!ensureAuthenticated()) {
      return;
    }

    setData((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        comments: updateCommentLike(current.comments, commentId),
      };
    });

    const result = await toggleCommentLike(commentId);

    if (!result.ok) {
      setData((current) => {
        if (!current) {
          return current;
        }
        return {
          ...current,
          comments: updateCommentLike(current.comments, commentId),
        };
      });
      Toast.show({ content: copy.actionPendingToast });
    }
  };

  const handleSubmitComment = async () => {
    if (!composerMode || !data) {
      return;
    }

    const content = composerText.trim();
    if (content.length === 0) {
      setComposerError(copy.comments.validationRequired);
      return;
    }
    if (content.length > COMMENT_MAX_LENGTH) {
      setComposerError(copy.comments.validationMaxLength);
      return;
    }

    setIsSubmittingComment(true);

    const tempId = `local-${Date.now()}`;
    const newComment: ReviewComment = {
      author: {
        id: 'viewer',
        name: copy.comments.currentUserName,
        tag: copy.comments.currentUserTag,
      },
      content,
      id: tempId,
      likes: 0,
      timeAgo: copy.comments.justNow,
    };

    setData((current) => {
      if (!current) {
        return current;
      }

      if (composerMode.type === 'reply') {
        return {
          ...current,
          comments: appendReply(current.comments, composerMode.parentCommentId, {
            ...newComment,
            replyTo: composerMode.replyToName,
          }),
          metrics: {
            ...current.metrics,
            commentsCount: current.metrics.commentsCount + 1,
          },
        };
      }

      return {
        ...current,
        comments: [newComment, ...current.comments],
        metrics: {
          ...current.metrics,
          commentsCount: current.metrics.commentsCount + 1,
        },
      };
    });

    const apiResult =
      composerMode.type === 'reply'
        ? await publishReply(composerMode.parentCommentId, content)
        : await publishComment(reviewId, content);

    setIsSubmittingComment(false);

    if (!apiResult.ok) {
      setData((current) => {
        if (!current) {
          return current;
        }
        const filterTempComment = (commentsList: ReviewComment[]): ReviewComment[] =>
          commentsList
            .filter((c) => c.id !== tempId)
            .map((c) => {
              if (c.replies) {
                return {
                  ...c,
                  replies: filterTempComment(c.replies),
                };
              }
              return c;
            });
        return {
          ...current,
          comments: filterTempComment(current.comments),
          metrics: {
            ...current.metrics,
            commentsCount: Math.max(0, current.metrics.commentsCount - 1),
          },
        };
      });
      Toast.show({ content: copy.actionPendingToast });
      return;
    }

    const realComment = apiResult.data;
    setData((current) => {
      if (!current) {
        return current;
      }
      const replaceTempComment = (commentsList: ReviewComment[]): ReviewComment[] =>
        commentsList.map((c) => {
          if (c.id === tempId) {
            return {
              ...realComment,
              author: {
                ...realComment.author,
                id: 'viewer',
              },
            };
          }
          if (c.replies) {
            return {
              ...c,
              replies: replaceTempComment(c.replies),
            };
          }
          return c;
        });
      return {
        ...current,
        comments: replaceTempComment(current.comments),
      };
    });

    Toast.show({
      icon: 'success',
      content:
        composerMode.type === 'reply'
          ? copy.comments.replySubmittedToast
          : copy.comments.commentSubmittedToast,
    });
    closeComposer();
  };

  const handleMoreActions = () => {
    ActionSheet.show({
      actions:
        viewerRole === 'owner'
          ? [{ text: copy.deleteReviewLabel, key: 'delete', danger: true }]
          : [{ text: copy.reportReviewLabel, key: 'report' }],
      onAction: (action) => {
        if (viewerRole === 'guest') {
          openLoginGuide();
          return;
        }
        if (action.key === 'delete') {
          setActiveSheet('delete');
        }
        if (action.key === 'report') {
          setActiveSheet('report');
        }
      },
    });
  };

  const handleDeleteConfirm = async () => {
    setActiveSheet(undefined);
    const result = await deleteReview(reviewId);
    if (!result.ok) {
      Toast.show({ content: copy.actionPendingToast });
      return;
    }
    Toast.show({ icon: 'success', content: copy.deletedToast });
    router.back();
  };

  const openDeleteCommentConfirm = (commentId: string) => {
    setCommentToDelete(commentId);
    setActiveCommentDeleteVisible(true);
  };

  const handleConfirmDeleteComment = async () => {
    if (!commentToDelete || !data) {
      return;
    }

    const commentId = commentToDelete;
    setCommentToDelete(null);
    setActiveCommentDeleteVisible(false);

    let removedCount = 0;
    const filterComment = (commentsList: ReviewComment[]): ReviewComment[] => {
      const filtered = commentsList.filter((c) => {
        if (c.id === commentId) {
          removedCount += 1;
          if (c.replies) {
            removedCount += c.replies.length;
          }
          return false;
        }
        return true;
      });
      return filtered.map((c) => {
        if (c.replies) {
          const originalRepliesLength = c.replies.length;
          const nextReplies = filterComment(c.replies);
          removedCount += originalRepliesLength - nextReplies.length;
          return {
            ...c,
            replies: nextReplies,
          };
        }
        return c;
      });
    };

    let originalComments: ReviewComment[] = [];
    setData((current) => {
      if (!current) {
        return current;
      }
      originalComments = current.comments;
      return {
        ...current,
        comments: filterComment(current.comments),
        metrics: {
          ...current.metrics,
          commentsCount: Math.max(0, current.metrics.commentsCount - removedCount),
        },
      };
    });

    const result = await deleteComment(commentId);

    if (!result.ok) {
      setData((current) => {
        if (!current) {
          return current;
        }
        return {
          ...current,
          comments: originalComments,
          metrics: {
            ...current.metrics,
            commentsCount: data.metrics.commentsCount,
          },
        };
      });
      Toast.show({ content: copy.actionPendingToast });
      return;
    }

    Toast.show({ icon: 'success', content: appCopy.profilePage.reviewsPage.deletedToast });
  };

  const handleSubmitReport = async () => {
    closeSheet();
    const reasonIndex = REPORT_OPTION_KEYS.indexOf(selectedReportReason) + 1;
    const result = await reportReview(reviewId, reasonIndex, reportDetail.trim() || undefined);

    if (!result.ok) {
      Toast.show({ content: copy.actionPendingToast });
      return;
    }

    Toast.show({ icon: 'success', content: copy.modals.report.successToast });
    setReportDetail('');
  };

  const handleLoginConfirm = () => {
    router.push(`/login?redirect=${encodeURIComponent(reviewReturnTo)}`);
  };

  const showContent = pageStatus === 'normal' && data;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <div className="sticky top-0 z-50 bg-sy-bg-card/90 backdrop-blur-md">
        <NavBar
          className="font-bold text-sy-text"
          onBack={() => {
            router.back();
          }}
          right={
            <div className="flex items-center gap-2 text-sy-text">
              <button
                aria-label={copy.shareLabel}
                className="inline-flex size-9 items-center justify-center rounded-sy-full transition-colors active:bg-sy-primary-light"
                onClick={() => Toast.show({ content: copy.sharePendingToast })}
                type="button"
              >
                <Share2 aria-hidden="true" className="size-5" />
              </button>
              <button
                aria-label={copy.moreActionsLabel}
                className="inline-flex size-9 items-center justify-center rounded-sy-full transition-colors active:bg-sy-primary-light"
                onClick={handleMoreActions}
                type="button"
              >
                <MoreHorizontal aria-hidden="true" className="size-5" />
              </button>
            </div>
          }
        >
          {copy.navTitle}
        </NavBar>
      </div>

      {pageStatus === 'loading' ? <ReviewDetailSkeleton /> : null}
      {pageStatus === 'empty' ? <ErrorState type="empty" /> : null}
      {pageStatus === 'error' ? (
        <ErrorState
          onRetry={() => {
            setPageStatus(data ? 'normal' : 'empty');
          }}
          type="error"
        />
      ) : null}

      {showContent ? (
        <div className="pb-[calc(72px+env(safe-area-inset-bottom))]">
          <StoreSummaryCard store={data.store} />
          <ReviewBody data={data} />
          <CommentsSection
            comments={data.comments}
            commentsCount={data.metrics.commentsCount}
            currentUserId={viewerRole === 'guest' ? '' : 'viewer'}
            onDeleteComment={openDeleteCommentConfirm}
            onReply={openReplyComposer}
            onToggleCommentLike={handleToggleCommentLike}
          />
          <BottomActionBar
            interactionState={data.interactionState ?? 'none'}
            metrics={data.metrics}
            onComment={openCommentComposer}
            onDislike={() => {
              void handleReviewVote('disliked');
            }}
            onLike={() => {
              void handleReviewVote('liked');
            }}
          />
        </div>
      ) : null}

      <GuestLoginSheet
        closeLabel={copy.modals.loginRequired.closeLabel}
        description={copy.modals.loginRequired.description}
        onClose={closeSheet}
        onPrimaryAction={handleLoginConfirm}
        primaryActionLabel={copy.modals.loginRequired.confirm}
        returnTo={reviewReturnTo}
        secondaryActionLabel={copy.modals.loginRequired.cancel}
        title={copy.modals.loginRequired.title}
        triggerSource={copy.modals.loginRequired.triggerSourceInteraction}
        visible={activeSheet === 'login'}
      />

      <Modal
        actions={[
          { key: 'cancel', text: copy.modals.deleteConfirm.cancel, onClick: closeSheet },
          {
            key: 'confirm',
            text: copy.modals.deleteConfirm.confirm,
            danger: true,
            onClick: handleDeleteConfirm,
          },
        ]}
        closeOnMaskClick
        content={copy.modals.deleteConfirm.description}
        onClose={closeSheet}
        title={copy.modals.deleteConfirm.title}
        visible={activeSheet === 'delete'}
      />

      <Modal
        actions={[
          {
            key: 'cancel',
            text: copy.modals.deleteConfirm.cancel,
            onClick: () => {
              setActiveCommentDeleteVisible(false);
            },
          },
          {
            key: 'confirm',
            text: copy.modals.deleteConfirm.confirm,
            danger: true,
            onClick: handleConfirmDeleteComment,
          },
        ]}
        closeOnMaskClick
        content={copy.modals.deleteConfirm.description}
        onClose={() => {
          setActiveCommentDeleteVisible(false);
        }}
        title={copy.modals.deleteConfirm.title}
        visible={activeCommentDeleteVisible}
      />

      <Popup
        bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
        closeOnMaskClick
        onMaskClick={closeSheet}
        position="bottom"
        visible={activeSheet === 'report'}
      >
        <div className="px-4 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <h2 className="text-center text-[17px] font-bold text-sy-text">
            {copy.modals.report.title}
          </h2>
          <p className="mt-2 text-center text-[13px] text-sy-text-secondary">
            {copy.modals.report.description}
          </p>
          <div className="mt-5 space-y-2">
            {REPORT_OPTION_KEYS.map((key) => {
              const option = copy.modals.report.options[key];
              const selected = selectedReportReason === key;
              return (
                <button
                  className={`flex w-full items-start justify-between rounded-sy-lg border px-3 py-3 text-left transition-colors ${
                    selected
                      ? 'border-sy-primary bg-sy-primary-light'
                      : 'border-sy-border bg-sy-bg-card'
                  }`}
                  key={key}
                  onClick={() => {
                    setSelectedReportReason(key);
                  }}
                  type="button"
                >
                  <span>
                    <span className="block text-[14px] font-medium text-sy-text">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-sy-text-secondary">
                      {option.desc}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 size-4 rounded-sy-full border ${
                      selected ? 'border-sy-primary bg-sy-primary' : 'border-sy-border'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <textarea
            aria-label={copy.modals.report.supplementTextarea}
            className="mt-4 min-h-20 w-full resize-none rounded-sy-lg border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] text-sy-text outline-none focus:border-sy-primary"
            maxLength={120}
            onChange={(e) => {
              setReportDetail(e.target.value);
            }}
            placeholder={copy.modals.report.supplementTextarea}
            value={reportDetail}
          />
          <button
            className="mt-4 h-11 w-full rounded-sy-md bg-sy-primary font-medium text-sy-primary-foreground"
            onClick={handleSubmitReport}
            type="button"
          >
            {copy.modals.report.submit}
          </button>
        </div>
      </Popup>

      <Popup
        bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
        closeOnMaskClick
        onMaskClick={closeComposer}
        position="bottom"
        visible={Boolean(composerMode)}
      >
        <div className="px-4 pt-5 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-sy-text">
              {composerMode?.type === 'reply'
                ? copy.comments.replyComposerTitle(composerMode.replyToName)
                : copy.comments.commentComposerTitle}
            </h2>
            <button
              className="text-[13px] text-sy-text-secondary"
              onClick={closeComposer}
              type="button"
            >
              {copy.comments.cancelReply}
            </button>
          </div>
          <textarea
            aria-label={
              composerMode?.type === 'reply'
                ? copy.comments.replyPlaceholderTemplate(composerMode.replyToName)
                : copy.comments.inputPlaceholder
            }
            className="min-h-28 w-full resize-none rounded-sy-lg border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] text-sy-text outline-none focus:border-sy-primary"
            maxLength={COMMENT_MAX_LENGTH + 20}
            onChange={(event) => {
              setComposerText(event.target.value);
              if (composerError) {
                setComposerError('');
              }
            }}
            placeholder={
              composerMode?.type === 'reply'
                ? copy.comments.replyPlaceholderTemplate(composerMode.replyToName)
                : copy.comments.inputPlaceholder
            }
            value={composerText}
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[12px] text-sy-error">{composerError}</span>
            <span
              className={`text-[12px] ${
                composerText.length > COMMENT_MAX_LENGTH
                  ? 'text-sy-error'
                  : 'text-sy-text-placeholder'
              }`}
            >
              {copy.comments.counterTemplate(composerText.length, COMMENT_MAX_LENGTH)}
            </span>
          </div>
          <button
            className="mt-4 h-11 w-full rounded-sy-md bg-sy-primary font-medium text-sy-primary-foreground disabled:bg-sy-text-placeholder"
            disabled={isSubmittingComment}
            onClick={handleSubmitComment}
            type="button"
          >
            {isSubmittingComment ? copy.comments.publishingButton : copy.comments.publishButton}
          </button>
        </div>
      </Popup>
    </div>
  );
}
