'use client';

import Image from 'next/image';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage.pendingAudit;

type PublishPendingAuditScreenProps = {
  onBackToStore: () => void;
};

export function PublishPendingAuditScreen({ onBackToStore }: PublishPendingAuditScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg px-6 pb-[calc(20px+env(safe-area-inset-bottom))] text-center">
      <section className="flex flex-1 flex-col items-center justify-center pt-12">
        <div className="mb-4 size-24">
          <Image
            alt={copy.illustrationAlt}
            className="object-contain opacity-90"
            fill={false}
            height={96}
            priority
            src="/assets/illustrations/publish-review/receipt-verify.webp"
            width={96}
          />
        </div>
        <h1 className="text-[18px] font-bold text-sy-text">{copy.title}</h1>
        <p className="mt-2 max-w-[280px] text-[13px] leading-6 text-sy-text-secondary">
          {copy.description}
        </p>
      </section>
      <button
        className="h-11 w-full rounded-sy-full border border-sy-border bg-sy-bg-card text-[14px] font-medium text-sy-text-secondary"
        onClick={onBackToStore}
        type="button"
      >
        {copy.backToStoreAction}
      </button>
    </div>
  );
}
