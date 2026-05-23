'use client';

import Image from 'next/image';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage.success;

type PublishSuccessScreenProps = {
  voucherPending: boolean;
  onViewReview: () => void;
  onBackToStore: () => void;
};

export function PublishSuccessScreen({
  voucherPending,
  onViewReview,
  onBackToStore,
}: PublishSuccessScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-[calc(20px+env(safe-area-inset-bottom))]">
      <section className="flex flex-col items-center px-6 pt-16 pb-6 text-center">
        <div className="mb-4 size-20">
          <Image
            alt={copy.illustrationAlt}
            className="object-contain"
            height={80}
            priority
            src="/assets/illustrations/publish-review/publish-success-check.svg"
            unoptimized
            width={80}
          />
        </div>
        <h1 className="text-[18px] font-bold text-sy-text">{copy.title}</h1>
        <p className="mt-2 max-w-[280px] text-[13px] leading-6 text-sy-text-secondary">
          {copy.description}
        </p>
      </section>

      {voucherPending ? (
        <section className="mx-4 mb-6 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
          <div className="flex items-start gap-3">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-sy-md bg-sy-bg">
              <Image
                alt={copy.voucherIllustrationAlt}
                className="object-contain"
                fill
                sizes="48px"
                src="/assets/illustrations/publish-review/receipt-verify.webp"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-sy-text">{copy.voucherPendingTitle}</p>
              <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary">
                {copy.voucherPendingDescription}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <div className="mt-auto flex flex-col gap-3 px-4">
        <button
          className="h-11 w-full rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
          onClick={onViewReview}
          type="button"
        >
          {copy.viewReviewAction}
        </button>
        <button
          className="h-11 w-full rounded-sy-full border border-sy-border bg-sy-bg-card text-[14px] font-medium text-sy-text-secondary"
          onClick={onBackToStore}
          type="button"
        >
          {copy.backToStoreAction}
        </button>
      </div>
    </div>
  );
}
