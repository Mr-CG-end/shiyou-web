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
    <section className="bg-sy-bg pb-3">
      <div className="relative z-0 aspect-video w-full overflow-hidden bg-sy-border">
        <Image
          alt={copy.coverAltTemplate(store.name)}
          className="object-cover"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src={store.primaryImageUrl}
        />
      </div>

      <div className="relative z-10 mx-3 -mt-3 rounded-sy-lg bg-sy-bg-card px-4 pt-4 pb-3 shadow-sy-md ring-1 ring-sy-border">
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
          </div>

          <div className="flex shrink-0 items-start pt-1">
            <p className="text-[16px] leading-none font-bold text-sy-primary">
              {store.pricePerPerson === null ? '暂无' : copy.priceTemplate(store.pricePerPerson)}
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
