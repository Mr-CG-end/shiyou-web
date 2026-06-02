'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { ActionSheet, Modal, Popup, Toast } from 'antd-mobile';
import { MoreHorizontal, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import { appCopy } from '@/content/copy';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewInteractionState,
} from '@/content/mock/review-detail';
import {
  getReviewComments,
  getReviewDetail,
  publishComment,
  publishReply,
  toggleCommentLike,
  deleteComment,
  reportReview,
  deleteReview,
  voteReview,
} from '@/libs/api/review-detail';
import type { ReviewCommentsPagination } from '@/libs/api/review-detail';
import { getCachedCurrentUser, getCurrentUser } from '@/libs/auth/current-user';
import { getSession } from '@/libs/auth/session';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import { GuestLoginSheet } from '../../../_components/GuestLoginSheet';
import { isReviewViewerReady, resolveReviewDetailViewerContext } from '../review-detail-auth';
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
const DEFAULT_COMMENT_PAGINATION: ReviewCommentsPagination = {
  hasMore: false,
  page: 1,
  pageSize: 20,
  total: 0,
};

type ComposerMode =
  | {
      type: 'comment';
    }
  | {
      parentCommentId: string;
      replyToName: string;
      type: 'reply';
    };

type LoadedReviewState =
  | {
      data: ReviewDetailData;
      pagination: ReviewCommentsPagination;
      status: 'normal';
    }
  | {
      status: 'empty' | 'error';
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

async function loadReviewState(
  reviewId: string,
  queryClient?: QueryClient,
): Promise<LoadedReviewState> {
  const getDetail = () => getReviewDetail(reviewId);
  const getComments = () => getReviewComments(reviewId);
  const [detailResult, commentsResult] = await Promise.all([
    queryClient
      ? queryClient.fetchQuery({
          queryFn: getDetail,
          queryKey: queryKeys.reviewDetail(reviewId),
          staleTime: QUERY_STALE_TIME.reviewDetail,
        })
      : getDetail(),
    queryClient
      ? queryClient.fetchQuery({
          queryFn: getComments,
          queryKey: queryKeys.comments(reviewId, 1, DEFAULT_COMMENT_PAGINATION.pageSize),
          staleTime: QUERY_STALE_TIME.comments,
        })
      : getComments(),
  ]);

  if (!detailResult.ok) {
    return { status: 'error' };
  }
  if (detailResult.data === null) {
    return { status: 'empty' };
  }

  const comments = commentsResult.ok ? commentsResult.data.comments : [];
  const commentsCount = commentsResult.ok
    ? commentsResult.data.total
    : detailResult.data.metrics.commentsCount;

  return {
    status: 'normal',
    data: {
      ...detailResult.data,
      comments,
      metrics: {
        ...detailResult.data.metrics,
        commentsCount,
      },
    },
    pagination: commentsResult.ok ? commentsResult.data.pagination : DEFAULT_COMMENT_PAGINATION,
  };
}

function invalidateReviewRelatedCaches(queryClient: QueryClient, reviewId: string): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.reviewDetail(reviewId) });
  void queryClient.invalidateQueries({ queryKey: ['review-comments', reviewId] });
  void queryClient.invalidateQueries({ queryKey: ['home-snapshot'] });
  void queryClient.invalidateQueries({ queryKey: ['search-results'] });
  void queryClient.invalidateQueries({ queryKey: ['profile-likes'] });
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
  initialCommentPagination,
  initialSheet,
  reviewId,
  status,
}: {
  reviewId: string;
  initialData?: ReviewDetailData;
  initialCommentPagination?: ReviewCommentsPagination;
  initialSheet?: ReviewDetailSheet;
  status: ReviewDetailStatus;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const copy = appCopy.reviewDetailPage;
  const reviewReturnTo = `/review/${reviewId}`;
  const [data, setData] = useState<ReviewDetailData | undefined>(initialData);
  const [pageStatus, setPageStatus] = useState<ReviewDetailStatus>(status);
  const [activeSheet, setActiveSheet] = useState<ReviewDetailSheet | undefined>(initialSheet);
  const [composerMode, setComposerMode] = useState<ComposerMode | undefined>();
  const [composerText, setComposerText] = useState('');
  const [composerError, setComposerError] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentPagination, setCommentPagination] = useState<ReviewCommentsPagination>(
    initialCommentPagination ?? {
      ...DEFAULT_COMMENT_PAGINATION,
      total: initialData?.metrics.commentsCount ?? 0,
    },
  );
  const [isLoadingMoreComments, setIsLoadingMoreComments] = useState(false);
  const [commentLoadMoreError, setCommentLoadMoreError] = useState(false);
  const [isSubmittingReviewVote, setIsSubmittingReviewVote] = useState(false);
  const [pendingCommentLikeIds, setPendingCommentLikeIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [selectedReportReason, setSelectedReportReason] =
    useState<(typeof REPORT_OPTION_KEYS)[number]>('falseContent');
  const [reportDetail, setReportDetail] = useState('');
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
  const [activeCommentDeleteVisible, setActiveCommentDeleteVisible] = useState(false);
  const [viewerContext, setViewerContext] = useState(() =>
    resolveReviewDetailViewerContext(getSession(), initialData?.author.id, getCachedCurrentUser()),
  );
  const [isViewerContextReady, setIsViewerContextReady] = useState(() =>
    isReviewViewerReady(getSession(), getCachedCurrentUser()),
  );

  useEffect(() => {
    let isActive = true;

    async function syncViewerContext() {
      const currentUser = await getCurrentUser();
      if (isActive) {
        setViewerContext(
          resolveReviewDetailViewerContext(getSession(), data?.author.id, currentUser),
        );
        setIsViewerContextReady(true);
      }
      if (!currentUser) {
        return;
      }
      const loaded = await loadReviewState(reviewId, queryClient);
      if (!isActive) {
        return;
      }
      setPageStatus(loaded.status);
      if (loaded.status === 'normal') {
        setData(loaded.data);
        setCommentPagination(loaded.pagination);
      }
    }

    void syncViewerContext();
    return () => {
      isActive = false;
    };
  }, [data?.author.id, queryClient, reviewId]);

  const closeSheet = () => {
    setActiveSheet(undefined);
  };

  const openLoginGuide = () => {
    setActiveSheet('login');
  };

  const ensureAuthenticated = () => {
    if (!isViewerContextReady) {
      Toast.show({ content: copy.checkingAuthToast });
      return false;
    }
    if (viewerContext.viewerRole === 'guest') {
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
    if (!ensureAuthenticated() || !data || isSubmittingReviewVote) {
      return;
    }

    setIsSubmittingReviewVote(true);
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
      setIsSubmittingReviewVote(false);
      return;
    }

    const updatedData = result.data;
    invalidateReviewRelatedCaches(queryClient, reviewId);
    setData((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        interactionState: updatedData.interactionState,
        metrics: {
          ...current.metrics,
          dislikes: updatedData.dislikeCount,
          likes: updatedData.likeCount,
        },
      };
    });

    if (nextState === 'liked') {
      Toast.show({ content: willCancel ? copy.reviewUnlikedToast : copy.reviewLikedToast });
      setIsSubmittingReviewVote(false);
      return;
    }

    Toast.show({ content: willCancel ? copy.reviewUndislikedToast : copy.reviewDislikedToast });
    setIsSubmittingReviewVote(false);
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!ensureAuthenticated() || pendingCommentLikeIds.has(commentId)) {
      return;
    }

    setPendingCommentLikeIds((current) => new Set(current).add(commentId));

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
    void queryClient.invalidateQueries({ queryKey: ['review-comments', reviewId] });
    setPendingCommentLikeIds((current) => {
      const next = new Set(current);
      next.delete(commentId);
      return next;
    });
  };

  const handleLoadMoreComments = async () => {
    if (!data || !commentPagination.hasMore || isLoadingMoreComments) {
      return;
    }

    setIsLoadingMoreComments(true);
    setCommentLoadMoreError(false);

    const nextCommentPage = commentPagination.page + 1;
    const result = await queryClient.fetchQuery({
      queryFn: () =>
        getReviewComments(reviewId, {
          page: nextCommentPage,
          size: commentPagination.pageSize,
        }),
      queryKey: queryKeys.comments(reviewId, nextCommentPage, commentPagination.pageSize),
      staleTime: QUERY_STALE_TIME.comments,
    });

    setIsLoadingMoreComments(false);

    if (!result.ok) {
      setCommentLoadMoreError(true);
      Toast.show({ content: copy.actionPendingToast });
      return;
    }

    setCommentPagination(result.data.pagination);
    setData((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        comments: [...current.comments, ...result.data.comments],
        metrics: {
          ...current.metrics,
          commentsCount: result.data.total,
        },
      };
    });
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
        id: viewerContext.currentUserId || 'viewer',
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
    invalidateReviewRelatedCaches(queryClient, reviewId);

    const realComment = apiResult.data;
    setData((current) => {
      if (!current) {
        return current;
      }
      const replaceTempComment = (commentsList: ReviewComment[]): ReviewComment[] =>
        commentsList.map((c) => {
          if (c.id === tempId) {
            return realComment;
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
    if (!isViewerContextReady) {
      Toast.show({ content: copy.checkingAuthToast });
      return;
    }

    ActionSheet.show({
      actions:
        viewerContext.viewerRole === 'owner'
          ? [{ text: copy.deleteReviewLabel, key: 'delete', danger: true }]
          : [{ text: copy.reportReviewLabel, key: 'report' }],
      onAction: (action) => {
        if (viewerContext.viewerRole === 'guest') {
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
    invalidateReviewRelatedCaches(queryClient, reviewId);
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
    invalidateReviewRelatedCaches(queryClient, reviewId);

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

  const handleRetryLoad = async () => {
    setPageStatus('loading');
    const loaded = await loadReviewState(reviewId, queryClient);
    setPageStatus(loaded.status);
    if (loaded.status === 'normal') {
      setData(loaded.data);
      setCommentPagination(loaded.pagination);
    }
  };

  const showContent = pageStatus === 'normal' && data;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <MobilePageHeader
        backLabel={copy.backLabel}
        onBack={() => {
          router.back();
        }}
        rightSlot={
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
        title={copy.navTitle}
      />

      {pageStatus === 'loading' ? <ReviewDetailSkeleton /> : null}
      {pageStatus === 'empty' ? <ErrorState type="empty" /> : null}
      {pageStatus === 'error' ? (
        <ErrorState
          onRetry={() => {
            void handleRetryLoad();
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
            currentUserId={viewerContext.currentUserId}
            hasMore={commentPagination.hasMore}
            isLoadingMore={isLoadingMoreComments}
            loadMoreError={commentLoadMoreError}
            onDeleteComment={openDeleteCommentConfirm}
            onLoadMore={handleLoadMoreComments}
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
