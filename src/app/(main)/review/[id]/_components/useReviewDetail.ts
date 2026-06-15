'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { ActionSheet, Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import {
  getReviewComments,
  getReviewDetail,
  publishComment,
  publishReply,
  toggleCommentLike,
  deleteComment,
  deleteReview,
  voteReview,
} from '@/libs/api/review-detail';
import type { ReviewCommentsPagination } from '@/libs/api/review-detail';
import { getCachedCurrentUser, getCurrentUser } from '@/libs/auth/current-user';
import { getSession } from '@/libs/auth/session';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewInteractionState,
} from '@/types/review-detail';
import { isReviewViewerReady, resolveReviewDetailViewerContext } from '../review-detail-auth';
import type { ReplyTarget } from './CommentsSection';
import { useVoucherUpload } from './useVoucherUpload';

export type ReviewDetailStatus = 'normal' | 'loading' | 'empty' | 'error';
export type ReviewDetailSheet = 'login' | 'report' | 'delete';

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
  const getDetail = async () => {
    const result = await getReviewDetail(reviewId);
    return result;
  };
  const getComments = async () => {
    const result = await getReviewComments(reviewId);
    return result;
  };
  let commentsResult, detailResult;
  try {
    [detailResult, commentsResult] = await Promise.all([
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
  } catch {
    return { status: 'error' };
  }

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

export function useReviewDetail({
  reviewId,
  initialData,
  initialCommentPagination,
  initialSheet,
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
  const isSubmittingReviewVoteRef = useRef(false);
  const [pendingCommentLikeIds, setPendingCommentLikeIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
  const [activeCommentDeleteVisible, setActiveCommentDeleteVisible] = useState(false);
  const localCommentVersionRef = useRef(0);
  const [viewerContext, setViewerContext] = useState(() =>
    resolveReviewDetailViewerContext(getSession(), initialData?.author.id, getCachedCurrentUser()),
  );
  const [isViewerContextReady, setIsViewerContextReady] = useState(() =>
    isReviewViewerReady(getSession(), getCachedCurrentUser()),
  );
  const isMountedRef = useRef(true);

  const [isEditPopupVisible, setIsEditPopupVisible] = useState(false);

  const { voucherInputRef, handleTriggerReupload, handleFileChange } = useVoucherUpload({
    reviewId,
    onSuccess: () => {
      invalidateReviewRelatedCaches(queryClient, reviewId);
    },
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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
    }

    void syncViewerContext();
    return () => {
      isActive = false;
    };
  }, [data?.author.id]);

  useEffect(() => {
    let isActive = true;
    const startedCommentVersion = localCommentVersionRef.current;

    async function fetchReviewData() {
      const currentUser = await getCurrentUser();
      if (!currentUser || !isActive) {
        return;
      }
      const loaded = await loadReviewState(reviewId, queryClient);
      if (!isActive) {
        return;
      }
      setPageStatus(loaded.status);
      if (loaded.status === 'normal') {
        const shouldPreserveLocalComments =
          localCommentVersionRef.current !== startedCommentVersion;
        setData((current) => {
          if (!shouldPreserveLocalComments || !current) {
            return loaded.data;
          }
          return {
            ...loaded.data,
            comments: current.comments,
            metrics: {
              ...loaded.data.metrics,
              commentsCount: current.metrics.commentsCount,
            },
          };
        });
        if (!shouldPreserveLocalComments) {
          setCommentPagination(loaded.pagination);
        }
      }
    }

    void fetchReviewData();
    return () => {
      isActive = false;
    };
  }, [queryClient, reviewId]);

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

  const handleReviewVote = async () => {
    if (!ensureAuthenticated() || !data || isSubmittingReviewVoteRef.current) {
      return;
    }

    isSubmittingReviewVoteRef.current = true;
    setIsSubmittingReviewVote(true);
    const currentState = data.interactionState ?? 'none';
    const willCancel = currentState === 'liked';
    const updatedState: ReviewInteractionState = willCancel ? 'none' : 'liked';

    setData((current) => {
      if (!current) {
        return current;
      }

      const likes =
        current.metrics.likes +
        (currentState === 'liked' ? -1 : 0) +
        (updatedState === 'liked' ? 1 : 0);

      return {
        ...current,
        interactionState: updatedState,
        metrics: {
          ...current.metrics,
          likes: Math.max(0, likes),
        },
      };
    });

    try {
      const result = await voteReview(reviewId, 'like');

      if (!result.ok) {
        setData((current) => {
          if (!current) {
            return current;
          }

          const likes =
            current.metrics.likes +
            (updatedState === 'liked' ? -1 : 0) +
            (currentState === 'liked' ? 1 : 0);

          return {
            ...current,
            interactionState: currentState,
            metrics: {
              ...current.metrics,
              likes: Math.max(0, likes),
            },
          };
        });
        Toast.show({ content: result.error?.message || copy.actionPendingToast });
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
            likes: updatedData.likeCount,
          },
        };
      });
    } finally {
      isSubmittingReviewVoteRef.current = false;
      setIsSubmittingReviewVote(false);
    }
    Toast.show({ content: willCancel ? copy.reviewUnlikedToast : copy.reviewLikedToast });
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
      Toast.show({ content: result.error?.message || copy.actionPendingToast });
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
    let result;
    try {
      result = await queryClient.fetchQuery({
        queryFn: async () => {
          const commentsResult = await getReviewComments(reviewId, {
            page: nextCommentPage,
            size: commentPagination.pageSize,
          });
          return commentsResult;
        },
        queryKey: queryKeys.comments(reviewId, nextCommentPage, commentPagination.pageSize),
        staleTime: QUERY_STALE_TIME.comments,
      });
    } catch {
      setCommentLoadMoreError(true);
      Toast.show({ content: copy.actionPendingToast });
      return;
    } finally {
      setIsLoadingMoreComments(false);
    }

    if (!result.ok) {
      setCommentLoadMoreError(true);
      Toast.show({ content: result.error?.message || copy.actionPendingToast });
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
    localCommentVersionRef.current += 1;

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
          ...(composerMode.type === 'comment'
            ? {
                metrics: {
                  ...current.metrics,
                  commentsCount: Math.max(0, current.metrics.commentsCount - 1),
                },
              }
            : {}),
        };
      });
      Toast.show({ content: apiResult.error?.message || copy.actionPendingToast });
      return;
    }
    invalidateReviewRelatedCaches(queryClient, reviewId);

    const realComment =
      composerMode.type === 'reply' && !apiResult.data.replyTo
        ? { ...apiResult.data, replyTo: composerMode.replyToName }
        : apiResult.data;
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
        setTimeout(() => {
          if (!isMountedRef.current) {
            return;
          }
          if (action.key === 'delete') {
            setActiveSheet('delete');
          }
          if (action.key === 'report') {
            setActiveSheet('report');
          }
        }, 300);
      },
    });
  };

  const handleDeleteConfirm = async () => {
    setActiveSheet(undefined);
    const result = await deleteReview(reviewId);
    if (!result.ok) {
      Toast.show({ content: result.error?.message || copy.actionPendingToast });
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

    const filterComment = (commentsList: ReviewComment[]): ReviewComment[] =>
      commentsList
        .filter((c) => c.id !== commentId)
        .map((c) => (c.replies ? { ...c, replies: filterComment(c.replies) } : c));

    let originalComments: ReviewComment[] = [];
    setData((current) => {
      if (!current) {
        return current;
      }
      originalComments = current.comments;
      const removesFirstLevelComment = current.comments.some((c) => c.id === commentId);
      return {
        ...current,
        comments: filterComment(current.comments),
        metrics: {
          ...current.metrics,
          commentsCount: Math.max(
            0,
            current.metrics.commentsCount - (removesFirstLevelComment ? 1 : 0),
          ),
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
      Toast.show({ content: result.error?.message || copy.actionPendingToast });
      return;
    }
    invalidateReviewRelatedCaches(queryClient, reviewId);

    Toast.show({ icon: 'success', content: copy.comments.commentDeletedToast });
  };

  const handleEditContent = () => {
    setIsEditPopupVisible(true);
  };

  const handleEditSuccess = (newContent: string) => {
    setData((prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        content: newContent,
      };
    });
    invalidateReviewRelatedCaches(queryClient, reviewId);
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

  return {
    copy,
    reviewReturnTo,
    data,
    pageStatus,
    activeSheet,
    composerMode,
    composerText,
    composerError,
    isSubmittingComment,
    commentPagination,
    isLoadingMoreComments,
    commentLoadMoreError,
    isSubmittingReviewVote,
    activeCommentDeleteVisible,
    viewerContext,
    isEditPopupVisible,
    setIsEditPopupVisible,
    closeSheet,
    openCommentComposer,
    openReplyComposer,
    closeComposer,
    handleReviewVote,
    handleToggleCommentLike,
    handleLoadMoreComments,
    handleSubmitComment,
    handleMoreActions,
    handleDeleteConfirm,
    openDeleteCommentConfirm,
    handleConfirmDeleteComment,
    handleEditContent,
    handleEditSuccess,
    handleTriggerReupload,
    handleFileChange,
    handleLoginConfirm,
    handleRetryLoad,
    showContent,
    setComposerText,
    setComposerError,
    setActiveCommentDeleteVisible,
    voucherInputRef,
    COMMENT_MAX_LENGTH,
  };
}
