'use client';

import { Star } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';
import type { PublishExistingStore } from '@/content/mock/publish-review';

const copy = appCopy.publishReviewPage.storeSearch;

type PublishStoreCardProps = {
  store: PublishExistingStore;
  onSelect: (store: PublishExistingStore) => void;
};

export function PublishStoreCard({ store, onSelect }: PublishStoreCardProps) {
  return (
    <button
      aria-label={copy.selectAriaLabel(store.name)}
      className="flex w-full items-start gap-3 rounded-sy-lg bg-sy-bg-card p-3 text-left shadow-sy-sm ring-1 ring-sy-border transition-colors active:bg-sy-primary-light/40"
      onClick={() => {
        onSelect(store);
      }}
      type="button"
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-sy-md bg-sy-border">
        <Image
          alt={copy.thumbAltTemplate(store.name)}
          className="object-cover"
          fill
          sizes="64px"
          src={store.thumbnailUrl}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[15px] font-semibold text-sy-text">{store.name}</span>
          {store.verified ? (
            <span className="shrink-0 rounded-sy-full bg-sy-primary-light px-1.5 py-0.5 text-[11px] text-sy-primary">
              {copy.verifiedLabel}
            </span>
          ) : null}
        </div>
        <p className="truncate text-[12px] text-sy-text-secondary">
          {store.scopeLabel} · {store.category}
        </p>
        <p className="truncate text-[12px] text-sy-text-placeholder">{store.locationDescription}</p>
        <div className="flex items-center gap-2 text-[12px] text-sy-text-secondary">
          <span
            aria-label={copy.ratingAriaLabel(store.rating)}
            className="flex items-center gap-0.5 font-semibold text-sy-primary"
          >
            <Star aria-hidden="true" className="size-3 fill-current" strokeWidth={0} />
            {store.rating.toFixed(1)}
          </span>
          <span>{copy.priceTemplate(store.pricePerPerson)}</span>
          <span className="text-sy-text-placeholder">
            {copy.distanceTemplate(store.distanceMeters)}
          </span>
        </div>
      </div>
    </button>
  );
}
