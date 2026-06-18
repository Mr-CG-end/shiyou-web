'use client';

import { ChevronRight, ImageOff, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ReviewDetailData } from '@/types/review-detail';

export function StoreSummaryCard({ store }: { store: ReviewDetailData['store'] }) {
  const copy = appCopy.reviewDetailPage.storeCard;
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      aria-label={copy.goStoreAriaLabel(store.name)}
      className="m-3 mb-0 flex items-center rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm transition-colors active:bg-sy-primary-light"
      href={`/store/${store.id}`}
    >
      <div className="bg-sy-bg-secondary relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border">
        {!store.coverUrl || imageFailed ? (
          <ImageOff className="size-5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
        ) : (
          <Image
            alt={copy.coverAltTemplate(store.name)}
            className="object-cover"
            fill
            onError={() => {
              setImageFailed(true);
            }}
            sizes="56px"
            src={store.coverUrl}
          />
        )}
      </div>

      <div className="ml-3 min-w-0 flex-1 -translate-y-1">
        <div className="mb-1.5 flex items-center gap-1.5">
          <h3 className="truncate text-base font-bold text-sy-text">{store.name}</h3>
        </div>
      </div>

      <div className="ml-2 flex shrink-0 flex-col items-end justify-center">
        <div className="flex items-center gap-0.5 font-bold text-sy-primary">
          <Star aria-hidden="true" className="size-3 fill-current" />
          <span className="text-lg leading-none">{copy.ratingTemplate(store.rating)}</span>
        </div>
        <div className="mt-1 text-xs text-sy-text-placeholder">
          {copy.priceTemplate(store.pricePerPerson)}
        </div>
      </div>
      <ChevronRight aria-hidden="true" className="ml-1.5 size-4 text-sy-text-placeholder" />
    </Link>
  );
}
