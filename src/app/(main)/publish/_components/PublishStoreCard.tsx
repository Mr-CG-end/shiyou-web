'use client';

import { ImageOff, Star } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { PublishExistingStore } from '@/content/mock/publish-review';

const copy = appCopy.publishReviewPage.storeSearch;

type PublishStoreCardProps = {
  store: PublishExistingStore;
  onSelect: (store: PublishExistingStore) => void;
};

export function PublishStoreCard({ store, onSelect }: PublishStoreCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <button
      aria-label={copy.selectAriaLabel(store.name)}
      className="w-full rounded-sy-lg bg-sy-bg-card p-3 text-left shadow-sy-sm transition-colors active:bg-sy-primary-light/40"
      onClick={() => {
        onSelect(store);
      }}
      type="button"
    >
      <span className="flex items-start gap-3">
        <span className="bg-sy-bg-secondary relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border">
          {!store.thumbnailUrl || thumbFailed ? (
            <ImageOff className="size-5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
          ) : (
            <Image
              alt={copy.thumbAltTemplate(store.name)}
              className="object-cover"
              fill
              onError={() =>{  setThumbFailed(true); }}
              sizes="80px"
              src={store.thumbnailUrl}
            />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <span className="flex items-start justify-between gap-2">
            <span className="truncate text-[15px] font-semibold text-sy-text">{store.name}</span>
            {store.verified ? (
              <span className="shrink-0 rounded-sy-full bg-sy-primary-light px-2 py-0.5 text-[11px] text-sy-primary">
                {copy.verifiedLabel}
              </span>
            ) : null}
          </span>

          <span className="mt-1 flex items-center gap-2 text-xs text-sy-text-secondary">
            <span
              aria-label={copy.ratingAriaLabel(store.rating)}
              className="flex items-center gap-0.5 font-semibold text-sy-primary"
            >
              <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
              {store.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">|</span>
            <span>{copy.priceTemplate(store.pricePerPerson)}</span>
            <span aria-hidden="true">|</span>
            <span>{copy.distanceTemplate(store.distanceMeters)}</span>
          </span>

          <span className="mt-1 truncate text-xs text-sy-text-secondary">
            {store.locationDescription}
          </span>

          <span className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center rounded-sy-sm bg-sy-primary-light px-1.5 py-0.5 text-[10px] font-medium text-sy-primary">
              {store.scopeLabel}
            </span>
            <span className="inline-flex items-center rounded-sy-sm bg-sy-primary-light px-1.5 py-0.5 text-[10px] font-medium text-sy-primary">
              {store.category}
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}
