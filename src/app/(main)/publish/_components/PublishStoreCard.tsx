'use client';

import { Star } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { SearchShopResult } from '@/types/search';

const copy = appCopy.publishReviewPage.storeSearch;

type PublishStoreCardProps = {
  store: SearchShopResult;
  onSelect: (store: SearchShopResult) => void;
};

export function PublishStoreCard({ store, onSelect }: PublishStoreCardProps) {
  const hasRating = store.rating > 0;

  return (
    <button
      aria-label={copy.selectAriaLabel(store.name)}
      className="w-full rounded-sy-lg bg-sy-bg-card p-3 text-left shadow-sy-sm transition-colors active:bg-sy-primary-light/40"
      onClick={() => {
        onSelect(store);
      }}
      type="button"
    >
      <span className="flex flex-col gap-1">
        <span className="truncate text-[15px] font-semibold text-sy-text">{store.name}</span>

        <span className="flex items-center gap-2 text-xs text-sy-text-secondary">
          {hasRating ? (
            <span
              aria-label={copy.ratingAriaLabel(store.rating)}
              className="flex items-center gap-0.5 font-semibold text-sy-primary"
            >
              <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
              {store.rating.toFixed(1)}
            </span>
          ) : (
            <span className="text-sy-text-placeholder">{copy.ratingEmptyLabel}</span>
          )}
          <span aria-hidden="true">|</span>
          <span>{copy.reviewCountTemplate(store.reviewCount)}</span>
          {store.pricePerPerson ? (
            <>
              <span aria-hidden="true">|</span>
              <span>{copy.priceTemplate(store.pricePerPerson)}</span>
            </>
          ) : null}
        </span>

        <span className="mt-0.5 truncate text-xs text-sy-text-secondary">{store.location}</span>
      </span>
    </button>
  );
}
