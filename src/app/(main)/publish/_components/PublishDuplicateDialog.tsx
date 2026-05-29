'use client';

import { Mask } from 'antd-mobile';
import { useId } from 'react';
import { appCopy } from '@/content/copy';

const { errors } = appCopy.publishReviewPage;

type PublishDuplicateDialogProps = {
  visible: boolean;
  onClose: () => void;
  onViewExisting: () => void;
  onBackToStore: () => void;
};

export function PublishDuplicateDialog({
  visible,
  onClose,
  onViewExisting,
  onBackToStore,
}: PublishDuplicateDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  if (!visible) {
    return null;
  }

  return (
    <Mask onMaskClick={onClose} visible={visible}>
      <div className="flex min-h-dvh items-center justify-center px-6">
        <div
          aria-describedby={descriptionId}
          aria-labelledby={titleId}
          className="w-full max-w-sm rounded-sy-xl bg-sy-bg-card p-5 text-center shadow-sy-lg ring-1 ring-sy-border"
          role="alertdialog"
        >
          <h2 className="text-[16px] font-bold text-sy-text" id={titleId}>
            {errors.duplicateReviewTitle}
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-sy-text-secondary" id={descriptionId}>
            {errors.duplicateReviewDescription}
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              className="h-11 w-full rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
              onClick={onViewExisting}
              type="button"
            >
              {errors.duplicateReviewView}
            </button>
            <button
              className="h-11 w-full rounded-sy-full border border-sy-border bg-sy-bg-card text-[14px] font-medium text-sy-text-secondary"
              onClick={onBackToStore}
              type="button"
            >
              {errors.duplicateReviewBack}
            </button>
          </div>
        </div>
      </div>
    </Mask>
  );
}
