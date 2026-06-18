'use client';

import Image from 'next/image';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage.pendingAudit;

type PublishPendingAuditScreenProps = {
  onBackToHome: () => void;
};

export function PublishPendingAuditScreen({ onBackToHome }: PublishPendingAuditScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-sy-primary-light/40 via-sy-bg to-sy-bg px-6 pb-[calc(24px+env(safe-area-inset-bottom))] text-center">
      <section className="relative flex flex-1 flex-col items-center justify-center pt-12">
        {/* Radar/Pulsing Animation Background */}
        <div className="relative mb-8 flex size-32 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-sy-primary/20 opacity-75"></div>
          <div className="absolute inset-2 animate-pulse rounded-full bg-sy-primary/10"></div>
          <div className="relative z-10 flex size-24 items-center justify-center rounded-full bg-white shadow-sy-lg">
            <Image
              alt={copy.illustrationAlt}
              className="object-contain"
              fill={false}
              height={56}
              priority
              src="/assets/illustrations/publish-review/receipt-verify.webp"
              width={56}
            />
          </div>
        </div>

        {/* Premium Typography */}
        <h1 className="bg-gradient-to-br from-sy-text to-sy-text-secondary bg-clip-text text-2xl font-extrabold tracking-tight text-transparent">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-[280px] text-[14px] leading-relaxed text-sy-text-secondary/90">
          {copy.description}
        </p>

        {/* Decorative Loading Indicator */}
        <div className="mt-10 flex space-x-2">
          <span className="size-2 animate-pulse rounded-full bg-sy-primary/60"></span>
          <span className="size-2 animate-pulse rounded-full bg-sy-primary/60 [animation-delay:150ms]"></span>
          <span className="size-2 animate-pulse rounded-full bg-sy-primary/60 [animation-delay:300ms]"></span>
        </div>
      </section>

      {/* Primary Action */}
      <div className="mt-auto pt-6">
        <button
          className="h-11 w-full rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
          onClick={onBackToHome}
          type="button"
        >
          返回首页
        </button>
      </div>
    </div>
  );
}
