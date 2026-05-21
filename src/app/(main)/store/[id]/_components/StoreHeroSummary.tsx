import { MapPin, Star } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';

const copy = appCopy.storeDetailPage.summary;

type StoreHeroSummaryProps = {
  store: StoreDetailData;
  onGoReview: () => void;
};

export function StoreHeroSummary({ store, onGoReview }: StoreHeroSummaryProps) {
  return (
    <section className="bg-sy-bg-card pb-3">
      <div className="relative z-0 aspect-video w-full overflow-hidden bg-sy-border">
        <Image
          alt={copy.coverAltTemplate(store.name)}
          className="object-cover"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src={store.primaryImageUrl}
        />
        {store.thumbnailUrls.length > 0 ? (
          <ul className="absolute right-3 bottom-3 flex gap-1.5">
            {store.thumbnailUrls.slice(0, 3).map((thumbUrl, index) => (
              <li
                className="relative size-12 overflow-hidden rounded-sy-md ring-2 ring-sy-bg-card"
                key={thumbUrl}
              >
                <Image
                  alt={copy.thumbAltTemplate(store.name, index + 1)}
                  className="object-cover"
                  fill
                  sizes="48px"
                  src={thumbUrl}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="relative z-10 mx-3 -mt-3 rounded-sy-lg bg-sy-bg-card px-4 pt-4 pb-3 shadow-sy-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[18px] font-bold text-sy-text">{store.name}</h1>
              {store.verified ? (
                <span className="shrink-0 rounded-sy-sm bg-sy-success-light px-1.5 py-0.5 text-[10px] font-medium text-sy-success">
                  {copy.verifiedLabel}
                </span>
              ) : null}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-sy-text-secondary">
              <span>{store.category}</span>
              <span aria-hidden="true">{copy.locationSeparator}</span>
              <span className="truncate">{store.locationDescription}</span>
            </p>
            <p className="mt-1.5 flex items-center gap-1 text-[12px] text-sy-text-placeholder">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-sy-primary" />
              {copy.distanceTemplate(store.distanceMeters)}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end pt-1">
            <div
              aria-label={copy.ratingAriaLabel(store.rating)}
              className="flex items-center gap-0.5 text-sy-primary"
            >
              <Star aria-hidden="true" className="size-3.5 fill-current" strokeWidth={0} />
              <span className="text-[20px] leading-none font-bold">{store.rating.toFixed(1)}</span>
            </div>
            <p className="mt-1 text-[11px] text-sy-text-placeholder">
              {copy.priceTemplate(store.pricePerPerson)}
            </p>
          </div>
        </div>

        <button
          aria-label={copy.goReviewAriaLabel(store.name)}
          className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
          onClick={onGoReview}
          type="button"
        >
          {copy.goReviewAction}
        </button>
      </div>
    </section>
  );
}
