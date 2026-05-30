'use client';

import { Mask } from 'antd-mobile';
import Image from 'next/image';
import { useId } from 'react';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage.confirmSubmit;

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-sy-text-placeholder">{label}</dt>
      <dd className="line-clamp-2 text-right text-sy-text">{value}</dd>
    </div>
  );
}

type PublishConfirmDialogProps = {
  visible: boolean;
  storeName: string;
  contentPreview: string;
  averageRating: number | undefined;
  imagesCount: number;
  voucherUploaded: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function PublishConfirmDialog({
  visible,
  storeName,
  contentPreview,
  averageRating,
  imagesCount,
  voucherUploaded,
  onCancel,
  onConfirm,
}: PublishConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  if (!visible) {
    return null;
  }

  return (
    <Mask onMaskClick={onCancel} visible={visible}>
      <div className="flex min-h-dvh items-center justify-center px-6">
        <div
          aria-describedby={descriptionId}
          aria-labelledby={titleId}
          className="w-full max-w-sm rounded-sy-xl bg-sy-bg-card p-5 text-center shadow-sy-lg ring-1 ring-sy-border"
          role="dialog"
        >
          <div className="mx-auto mb-3 size-14">
            <Image
              alt={copy.illustrationAlt}
              className="object-contain"
              height={56}
              src="/assets/illustrations/publish-review/publish-confirm-warning.svg"
              unoptimized
              width={56}
            />
          </div>
          <h2 className="text-[17px] font-bold text-sy-text" id={titleId}>
            {copy.title}
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-sy-text-secondary" id={descriptionId}>
            {copy.description}
          </p>

          <dl className="mt-4 grid grid-cols-1 gap-2 rounded-sy-lg bg-sy-bg p-3 text-left text-[12px] text-sy-text-secondary ring-1 ring-sy-border">
            <SummaryRow label={copy.summaryStoreLabel} value={storeName} />
            <SummaryRow
              label={copy.summaryRatingLabel}
              value={averageRating === undefined ? '-' : averageRating.toFixed(1)}
            />
            <SummaryRow label={copy.summaryContentLabel} value={contentPreview} />
            <SummaryRow
              label={copy.summaryImagesLabel}
              value={copy.summaryImagesTemplate(imagesCount)}
            />
            <SummaryRow
              label={copy.summaryVoucherLabel}
              value={voucherUploaded ? copy.summaryVoucherUploaded : copy.summaryVoucherNone}
            />
          </dl>

          <div className="mt-5 flex gap-3">
            <button
              className="h-11 flex-1 rounded-sy-full border border-sy-border bg-sy-bg-card text-[14px] font-medium text-sy-text-secondary"
              onClick={onCancel}
              type="button"
            >
              {copy.cancelAction}
            </button>
            <button
              className="h-11 flex-1 rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
              onClick={onConfirm}
              type="button"
            >
              {copy.confirmAction}
            </button>
          </div>
        </div>
      </div>
    </Mask>
  );
}
