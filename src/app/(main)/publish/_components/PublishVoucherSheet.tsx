'use client';

import { Popup } from 'antd-mobile';
import { Info, RefreshCw, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useId } from 'react';
import { appCopy } from '@/content/copy';
import type { PublishVoucherStatus } from '../publish-review-state';

const sheetCopy = appCopy.publishReviewPage.voucherSheet;

type PublishVoucherSheetProps = {
  visible: boolean;
  status: PublishVoucherStatus;
  thumbUrl?: string;
  onClose: () => void;
  onUpload: () => void;
  onRetry: () => void;
  onRemove: () => void;
  onSkip: () => void;
};

export function PublishVoucherSheet({
  visible,
  status,
  thumbUrl,
  onClose,
  onUpload,
  onRetry,
  onRemove,
  onSkip,
}: PublishVoucherSheetProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <Popup
      bodyStyle={{
        borderTopLeftRadius: 'var(--sy-radius-xl)',
        borderTopRightRadius: 'var(--sy-radius-xl)',
        overflow: 'hidden',
        maxHeight: '72dvh',
      }}
      closeOnMaskClick
      onMaskClick={onClose}
      position="bottom"
      visible={visible}
    >
      <section
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        className="mx-auto flex w-full max-w-md flex-col gap-4 bg-sy-bg-card px-5 pt-6 pb-[calc(20px+env(safe-area-inset-bottom))]"
      >
        <header>
          <h2 className="text-[17px] font-bold text-sy-text" id={titleId}>
            {sheetCopy.title}
          </h2>
          <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary" id={descriptionId}>
            {sheetCopy.description}
          </p>
        </header>

        <section className="flex gap-3 rounded-sy-lg bg-sy-bg p-3 ring-1 ring-sy-border">
          <Info
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-sy-primary"
            strokeWidth={2}
          />
          <div className="flex flex-col gap-1">
            <p className="text-[12px] font-semibold text-sy-text">{sheetCopy.privacyTitle}</p>
            <ul className="space-y-0.5 text-[12px] text-sy-text-secondary">
              {sheetCopy.privacyItems.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>
        </section>

        {status === 'uploaded' && thumbUrl ? (
          <section className="flex items-start gap-3 rounded-sy-lg bg-sy-bg p-3 ring-1 ring-sy-primary/30">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-sy-md">
              <Image
                alt={sheetCopy.thumbAlt}
                className="object-cover"
                fill
                sizes="64px"
                src={thumbUrl}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-sy-primary">{sheetCopy.uploadedLabel}</p>
              <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary">
                {sheetCopy.uploadedDescription}
              </p>
            </div>
            <button
              aria-label={sheetCopy.removeAction}
              className="inline-flex size-7 items-center justify-center rounded-sy-full text-sy-text-placeholder active:bg-sy-primary-light"
              onClick={onRemove}
              type="button"
            >
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </button>
          </section>
        ) : null}

        {status === 'failed' ? (
          <section className="flex flex-col gap-2 rounded-sy-lg bg-sy-error/5 p-3 ring-1 ring-sy-error/30">
            <p className="text-[13px] font-semibold text-sy-error">{sheetCopy.failedLabel}</p>
            <p className="text-[12px] leading-5 text-sy-text-secondary">
              {sheetCopy.failedDescription}
            </p>
            <div className="flex gap-2">
              <button
                className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-sy-full bg-sy-primary text-[13px] font-medium text-sy-primary-foreground"
                onClick={onRetry}
                type="button"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" strokeWidth={2} />
                {sheetCopy.retryAction}
              </button>
              <button
                className="h-9 flex-1 rounded-sy-full bg-sy-bg-card text-[13px] text-sy-text-secondary ring-1 ring-sy-border"
                onClick={onSkip}
                type="button"
              >
                {sheetCopy.skipAction}
              </button>
            </div>
          </section>
        ) : null}

        {status === 'uploading' ? (
          <section className="rounded-sy-lg bg-sy-bg p-3 text-center text-[13px] text-sy-text-secondary ring-1 ring-sy-border">
            {sheetCopy.uploadingLabel}
          </section>
        ) : null}

        {status === 'none' || status === 'uploaded' ? (
          <button
            className="h-11 w-full rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
            onClick={onUpload}
            type="button"
          >
            {status === 'uploaded' ? sheetCopy.replaceAction : sheetCopy.uploadAction}
          </button>
        ) : null}

        <button
          className="h-11 w-full rounded-sy-full bg-sy-bg-card text-[14px] text-sy-text-secondary ring-1 ring-sy-border"
          onClick={onClose}
          type="button"
        >
          {sheetCopy.doneAction}
        </button>
      </section>
    </Popup>
  );
}
