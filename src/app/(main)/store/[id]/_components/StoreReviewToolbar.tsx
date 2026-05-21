'use client';

import { SlidersHorizontal } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { StoreDetailFilters, StoreDetailSort } from '../store-detail-state';

const copy = appCopy.storeDetailPage.reviewSection;

type StoreReviewToolbarProps = {
  totalReviewsCount: number;
  visibleReviewsCount: number;
  isDefaultView: boolean;
  sort: StoreDetailSort;
  filters: StoreDetailFilters;
  onSortChange: (next: StoreDetailSort) => void;
  onToggleFilter: (key: keyof StoreDetailFilters) => void;
  onOpenFilterSheet: () => void;
};

const SORT_CHIPS = copy.sortChips;
const FILTER_CHIPS: { key: keyof StoreDetailFilters; label: string }[] = [
  { key: 'hasImage', label: copy.filterChips.hasImage },
  { key: 'verifiedOnly', label: copy.filterChips.verifiedOnly },
];

export function StoreReviewToolbar({
  totalReviewsCount,
  visibleReviewsCount,
  isDefaultView,
  sort,
  filters,
  onSortChange,
  onToggleFilter,
  onOpenFilterSheet,
}: StoreReviewToolbarProps) {
  const countLabel = isDefaultView
    ? copy.countTemplate(totalReviewsCount)
    : copy.filteredCountTemplate(visibleReviewsCount, totalReviewsCount);

  return (
    <section className="mt-3 px-3">
      <header className="mb-2 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[15px] font-bold text-sy-text">{copy.sectionTitle}</h2>
          <span className="text-[11px] text-sy-text-placeholder">{countLabel}</span>
        </div>
        <button
          aria-label={copy.filterEntryAriaLabel}
          className="inline-flex items-center gap-1 rounded-sy-full bg-sy-bg-card px-2.5 py-1 text-[12px] text-sy-text-secondary shadow-sy-sm"
          onClick={onOpenFilterSheet}
          type="button"
        >
          <SlidersHorizontal aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          {copy.filterEntry}
        </button>
      </header>

      <ul className="flex flex-wrap items-center gap-2">
        {SORT_CHIPS.map((label) => {
          const active = sort === label;
          return (
            <li key={label}>
              <button
                aria-label={copy.sortChipAriaLabel(label)}
                aria-pressed={active}
                className={`rounded-sy-full border px-3 py-1 text-[12px] transition-colors ${
                  active
                    ? 'border-sy-primary bg-sy-primary-light text-sy-primary'
                    : 'border-sy-border bg-sy-bg-card text-sy-text-secondary'
                }`}
                onClick={() => {
                  onSortChange(label);
                }}
                type="button"
              >
                {label}
              </button>
            </li>
          );
        })}

        {FILTER_CHIPS.map(({ key, label }) => {
          const active = filters[key];
          return (
            <li key={key}>
              <button
                aria-label={copy.filterChipAriaLabel(label, active)}
                aria-pressed={active}
                className={`rounded-sy-full border px-3 py-1 text-[12px] transition-colors ${
                  active
                    ? 'border-sy-primary bg-sy-primary-light text-sy-primary'
                    : 'border-sy-border bg-sy-bg-card text-sy-text-secondary'
                }`}
                onClick={() => {
                  onToggleFilter(key);
                }}
                type="button"
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
