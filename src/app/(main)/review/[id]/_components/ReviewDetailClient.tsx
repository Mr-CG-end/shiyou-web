'use client';

import { Modal, Toast } from 'antd-mobile';
import { MoreHorizontal, Share2, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import type { ReviewCommentsPagination } from '@/libs/api/review-detail';
import type { ReviewDetailData } from '@/types/review-detail';
import { GuestLoginSheet } from '../../../_components/GuestLoginSheet';
import { BottomActionBar } from './BottomActionBar';
import { CommentComposerPopup } from './CommentComposerPopup';
import { CommentsSection } from './CommentsSection';
import { EditContentPopup } from './EditContentPopup';
import { ErrorState } from './ErrorState';
import { ReportPopup } from './ReportPopup';
import { ReviewBody } from './ReviewBody';
import { ReviewDetailSkeleton } from './ReviewDetailSkeleton';
import { StoreSummaryCard } from './StoreSummaryCard';
import { useReviewDetail } from './useReviewDetail';
import type { ReviewDetailSheet, ReviewDetailStatus } from './useReviewDetail';

export type { ReviewDetailSheet, ReviewDetailStatus };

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
  const {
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
  } = useReviewDetail({
    reviewId,
    initialData,
    initialCommentPagination,
    initialSheet,
    status,
  });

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

      {showContent && data ? (
        <div className="pb-[calc(72px+env(safe-area-inset-bottom))]">
          {viewerContext.viewerRole === 'owner' && data.verifiedStatus === 3 ? (
            <div className="mx-4 mt-3 flex flex-col gap-3 rounded-sy-lg border border-sy-warning/20 bg-sy-warning/10 p-4 text-sy-warning">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-5 shrink-0" />
                <span className="text-sm font-semibold">{copy.reuploadBanner.warningText}</span>
              </div>
              <div className="flex gap-3">
                <button
                  className="flex-1 rounded-sy-full border border-sy-warning/30 bg-sy-warning/10 py-2 text-xs font-semibold transition-colors active:bg-sy-warning/20"
                  onClick={handleEditContent}
                  type="button"
                >
                  {copy.reuploadBanner.editContentButton}
                </button>
                <button
                  className="flex-1 rounded-sy-full bg-sy-warning py-2 text-xs font-semibold text-white transition-colors active:opacity-90"
                  onClick={handleTriggerReupload}
                  type="button"
                >
                  {copy.reuploadBanner.reuploadVoucherButton}
                </button>
              </div>
            </div>
          ) : null}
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
            hidden={Boolean(activeSheet) || Boolean(composerMode) || activeCommentDeleteVisible}
            interactionState={data.interactionState ?? 'none'}
            likeDisabled={isSubmittingReviewVote}
            metrics={data.metrics}
            onComment={openCommentComposer}
            onLike={() => {
              void handleReviewVote();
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

      <ReportPopup onClose={closeSheet} reviewId={reviewId} visible={activeSheet === 'report'} />

      <CommentComposerPopup
        composerError={composerError}
        composerMode={composerMode}
        composerText={composerText}
        isSubmittingComment={isSubmittingComment}
        onClose={closeComposer}
        onSubmit={handleSubmitComment}
        setComposerError={setComposerError}
        setComposerText={setComposerText}
        visible={Boolean(composerMode)}
      />

      <EditContentPopup
        initialContent={data?.content ?? ''}
        onClose={() => {
          setIsEditPopupVisible(false);
        }}
        onSuccess={handleEditSuccess}
        reviewId={reviewId}
        visible={isEditPopupVisible}
      />

      <input
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        ref={voucherInputRef}
        type="file"
      />
    </div>
  );
}
