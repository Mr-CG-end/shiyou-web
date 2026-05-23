'use client';

import { SlidersHorizontal } from 'lucide-react';
import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.reviewSection;

type StoreReviewToolbarProps = {
  totalReviewsCount: number;
  visibleReviewsCount: number;
  showFilteredCount: boolean;
  onOpenFilterSheet: () => void;
};

export function StoreReviewToolbar({
  totalReviewsCount,
  visibleReviewsCount,
  showFilteredCount,
  onOpenFilterSheet,
}: StoreReviewToolbarProps) {
  const countLabel = showFilteredCount
    ? copy.filteredCountTemplate(visibleReviewsCount, totalReviewsCount)
    : copy.countTemplate(totalReviewsCount);

  return (
    <header className="flex items-center justify-between">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[15px] font-bold text-sy-text">{copy.sectionTitle}</h2>
        <span className="text-[11px] text-sy-text-placeholder">{countLabel}</span>
      </div>
      <button
        aria-label={copy.filterEntryAriaLabel}
        className="inline-flex items-center gap-1 rounded-sy-full border border-sy-border bg-sy-bg-card px-2.5 py-1 text-[12px] text-sy-text-secondary"
        onClick={onOpenFilterSheet}
        type="button"
      >
        <SlidersHorizontal aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
        {copy.filterEntry}
      </button>
    </header>
  );
}
