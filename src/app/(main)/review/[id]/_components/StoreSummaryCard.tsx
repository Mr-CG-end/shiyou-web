import { ChevronRight, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ReviewDetailData } from '@/content/mock/review-detail';

export function StoreSummaryCard({ store }: { store: ReviewDetailData['store'] }) {
  const copy = appCopy.reviewDetailPage.storeCard;

  return (
    <Link
      aria-label={copy.goStoreAriaLabel(store.name)}
      className="m-3 mb-0 flex items-center rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm transition-colors active:bg-sy-primary-light"
      href={`/store/${store.id}`}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-sy-md bg-sy-border">
        <Image
          alt={copy.coverAltTemplate(store.name)}
          className="object-cover"
          fill
          sizes="56px"
          src={store.coverUrl}
        />
      </div>

      <div className="ml-3 min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-1.5">
          <h3 className="truncate text-[15px] font-bold text-sy-text">{store.name}</h3>
          <span className="shrink-0 rounded-sy-sm bg-sy-primary-light px-1 text-[10px] font-medium text-sy-primary">
            {store.category}
          </span>
        </div>

        <div className="mb-1 flex items-center gap-1.5 text-[11px] text-sy-text-secondary">
          <span className="rounded-sy-sm bg-emerald-50 px-1 text-sy-success">
            {copy.verifiedLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{store.category}</span>
          <span aria-hidden="true">·</span>
          <span>{copy.distanceTemplate(store.distanceMeters)}</span>
        </div>
      </div>

      <div className="ml-2 flex shrink-0 flex-col items-end justify-center">
        <div className="flex items-center gap-0.5 font-bold text-sy-primary">
          <Star aria-hidden="true" className="size-3 fill-current" />
          <span className="text-[17px] leading-none">{copy.ratingTemplate(store.rating)}</span>
        </div>
        <div className="mt-1 text-[11px] text-sy-text-placeholder">
          {copy.priceTemplate(store.pricePerPerson)}
        </div>
      </div>
      <ChevronRight aria-hidden="true" className="ml-1.5 size-4 text-sy-text-placeholder" />
    </Link>
  );
}
