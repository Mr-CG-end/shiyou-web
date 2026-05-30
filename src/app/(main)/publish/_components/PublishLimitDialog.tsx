'use client';

import { Mask } from 'antd-mobile';
import { useId } from 'react';
import { appCopy } from '@/content/copy';

const pendingCopy = appCopy.publishReviewPage.pendingStore;

type PublishLimitDialogProps = {
  visible: boolean;
  onClose: () => void;
};

export function PublishLimitDialog({ visible, onClose }: PublishLimitDialogProps) {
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
            {pendingCopy.limitErrorTitle}
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-sy-text-secondary" id={descriptionId}>
            {pendingCopy.limitErrorDescription}
          </p>
          <button
            className="mt-5 h-11 w-full rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
            onClick={onClose}
            type="button"
          >
            {pendingCopy.limitErrorAction}
          </button>
        </div>
      </div>
    </Mask>
  );
}
