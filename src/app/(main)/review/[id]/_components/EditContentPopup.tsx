'use client';

import { Popup, Toast } from 'antd-mobile';
import { useState, useEffect } from 'react';
import { appCopy } from '@/content/copy';
import { updateReview } from '@/libs/api/review-detail';

type EditContentPopupProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (newContent: string) => void;
  initialContent: string;
  reviewId: string;
};

export function EditContentPopup({
  visible,
  onClose,
  onSuccess,
  initialContent,
  reviewId,
}: EditContentPopupProps) {
  const copy = appCopy.reviewDetailPage;
  const [editContentText, setEditContentText] = useState(initialContent);
  const [editContentError, setEditContentError] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Sync state with initialContent when popup becomes visible or initialContent changes
  useEffect(() => {
    if (visible) {
      setEditContentText(initialContent);
      setEditContentError('');
    }
  }, [visible, initialContent]);

  const handleSubmitEdit = async () => {
    let length = 0;
    for (const _char of editContentText) {
      length += 1;
    }
    if (length < 20) {
      setEditContentError(copy.editPopup.validationTooShort(20));
      return;
    }
    if (length > 500) {
      setEditContentError(copy.editPopup.validationTooLong(500));
      return;
    }

    setEditContentError('');
    setIsSubmittingEdit(true);
    const toastHandler = Toast.show({
      icon: 'loading',
      content: copy.reuploadToasts.updatingContent,
      duration: 0,
    });

    try {
      const result = await updateReview(reviewId, { content: editContentText });
      toastHandler.close();
      if (!result.ok) {
        Toast.show({
          icon: 'fail',
          content: result.error?.message || copy.reuploadToasts.updateFailed,
        });
        setIsSubmittingEdit(false);
        return;
      }

      onSuccess(editContentText);
      onClose();
      Toast.show({
        icon: 'success',
        content: copy.reuploadToasts.contentUpdated,
      });
    } catch {
      toastHandler.close();
      Toast.show({
        icon: 'fail',
        content: copy.reuploadToasts.updateFailed,
      });
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  return (
    <Popup
      bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      closeOnMaskClick
      onMaskClick={() => {
        if (!isSubmittingEdit) {
          onClose();
        }
      }}
      position="bottom"
      visible={visible}
    >
      <div className="px-4 pt-5 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-sy-text">{copy.editPopup.title}</h2>
          <button
            className="text-[13px] text-sy-text-secondary disabled:opacity-50"
            disabled={isSubmittingEdit}
            onClick={onClose}
            type="button"
          >
            {copy.editPopup.cancelButton}
          </button>
        </div>
        <textarea
          aria-label={copy.editPopup.placeholder}
          className="min-h-28 w-full resize-none rounded-sy-lg border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] text-sy-text outline-none focus:border-sy-primary disabled:bg-sy-bg-card/50"
          disabled={isSubmittingEdit}
          maxLength={520}
          onChange={(event) => {
            setEditContentText(event.target.value);
            if (editContentError) {
              setEditContentError('');
            }
          }}
          placeholder={copy.editPopup.placeholder}
          value={editContentText}
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[12px] text-sy-error">{editContentError}</span>
          <span
            className={`text-[12px] ${
              editContentText.length > 500 ? 'text-sy-error' : 'text-sy-text-placeholder'
            }`}
          >
            {copy.comments.counterTemplate(editContentText.length, 500)}
          </span>
        </div>
        <button
          className="mt-4 h-11 w-full rounded-sy-md bg-sy-primary font-medium text-sy-primary-foreground disabled:bg-sy-text-placeholder"
          disabled={isSubmittingEdit}
          onClick={handleSubmitEdit}
          type="button"
        >
          {copy.editPopup.submitButton}
        </button>
      </div>
    </Popup>
  );
}
