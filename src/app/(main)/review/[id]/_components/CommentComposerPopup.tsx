'use client';

import { Popup } from 'antd-mobile';
import { appCopy } from '@/content/copy';

type CommentComposerPopupProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  composerMode:
    | { type: 'comment' }
    | { type: 'reply'; parentCommentId: string; replyToName: string }
    | undefined;
  composerText: string;
  setComposerText: (value: string) => void;
  composerError: string;
  setComposerError: (value: string) => void;
  isSubmittingComment: boolean;
};

export function CommentComposerPopup({
  visible,
  onClose,
  onSubmit,
  composerMode,
  composerText,
  setComposerText,
  composerError,
  setComposerError,
  isSubmittingComment,
}: CommentComposerPopupProps) {
  const copy = appCopy.reviewDetailPage;
  const COMMENT_MAX_LENGTH = 200;

  if (!composerMode) {
    return null;
  }

  const isReply = composerMode.type === 'reply';
  const replyToName = isReply ? composerMode.replyToName : '';

  return (
    <Popup
      bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      closeOnMaskClick
      onMaskClick={onClose}
      position="bottom"
      visible={visible}
    >
      <div className="px-4 pt-5 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-sy-text">
            {isReply
              ? copy.comments.replyComposerTitle(replyToName)
              : copy.comments.commentComposerTitle}
          </h2>
          <button className="text-[13px] text-sy-text-secondary" onClick={onClose} type="button">
            {copy.comments.cancelReply}
          </button>
        </div>
        <textarea
          aria-label={
            isReply
              ? copy.comments.replyPlaceholderTemplate(replyToName)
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
            isReply
              ? copy.comments.replyPlaceholderTemplate(replyToName)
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
          onClick={onSubmit}
          type="button"
        >
          {isSubmittingComment ? copy.comments.publishingButton : copy.comments.publishButton}
        </button>
      </div>
    </Popup>
  );
}
