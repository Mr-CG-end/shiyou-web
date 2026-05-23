import { Clock, MapPin, Star, Store, Timer, Utensils, Wallet } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ReviewDetailData } from '@/content/mock/review-detail';

const SUB_RATING_ICON = {
  taste: Utensils,
  value: Wallet,
  environment: Store,
  service: Timer,
} as const;

const SUB_RATING_LABEL = {
  taste: appCopy.reviewDetailPage.subRatings.taste,
  value: appCopy.reviewDetailPage.subRatings.value,
  environment: appCopy.reviewDetailPage.subRatings.environment,
  service: appCopy.reviewDetailPage.subRatings.service,
} as const;

function StarRating({
  label,
  value,
}: {
  label: keyof ReviewDetailData['subRatings'];
  value: number;
}) {
  const fullStars = Math.floor(value);
  const Icon = SUB_RATING_ICON[label];

  return (
    <div className="flex flex-col items-center">
      <div className="mb-1 flex items-center gap-1 text-xs text-sy-text-secondary">
        <Icon aria-hidden="true" className="size-3.5" />
        <span>{SUB_RATING_LABEL[label]}</span>
      </div>
      <div className="text-lg font-bold text-sy-text">{value.toFixed(1)}</div>
      <div className="mt-0.5 flex text-[10px] text-sy-rank-gold">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            aria-hidden="true"
            className={`size-3 ${index < fullStars ? 'fill-current' : 'text-sy-border'}`}
            key={index}
          />
        ))}
      </div>
    </div>
  );
}

export function ReviewBody({ data }: { data: ReviewDetailData }) {
  const copy = appCopy.reviewDetailPage;
  const { author, content, images, tags, subRatings, store } = data;

  return (
    <div className="m-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative size-10 overflow-hidden rounded-sy-full bg-sy-border">
            {author.avatarUrl ? (
              <Image
                alt={copy.author.avatarAltTemplate(author.name)}
                className="object-cover"
                fill
                sizes="40px"
                src={author.avatarUrl}
              />
            ) : (
              <span className="flex size-full items-center justify-center text-sm text-sy-text-secondary">
                {author.name.slice(0, 1)}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold text-sy-text">{author.name}</span>
              {author.tag ? (
                <span className="rounded-sy-sm bg-sy-primary-light px-1 py-[1px] text-[10px] text-sy-primary">
                  {author.tag}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 text-[11px] text-sy-text-placeholder">
              {data.timeAgo}
              <span aria-hidden="true"> · </span>
              <span className="rounded-sy-sm bg-sy-primary-light px-1 text-sy-primary">
                {copy.author.publishedLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="mb-3 text-[15px] leading-relaxed whitespace-pre-wrap text-sy-text">{content}</p>

      {images.length > 0 ? (
        <div
          className={`mb-4 grid gap-1.5 ${(() => {
            if (images.length === 1) {
              return 'grid-cols-1';
            }
            if (images.length === 2) {
              return 'grid-cols-2';
            }
            return 'grid-cols-3';
          })()}`}
        >
          {images.map((src, index) => (
            <div
              className={`relative overflow-hidden rounded-sy-lg bg-sy-border ${
                images.length === 1 ? 'aspect-[4/3]' : 'aspect-square'
              }`}
              key={src}
            >
              <Image
                alt={copy.reviewImageAltTemplate(store.name, index + 1)}
                className="object-cover"
                fill
                sizes="(max-width: 448px) 30vw, 136px"
                src={src}
              />
            </div>
          ))}
        </div>
      ) : null}

      {tags.length > 0 ? (
        <div className="mb-5 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              className="rounded-sy-full bg-sy-primary-light px-2.5 py-1 text-xs font-medium text-sy-primary"
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mb-4 h-px w-full bg-sy-border" />

      <div className="mb-2 text-[13px] font-bold text-sy-text">{copy.subRatings.title}</div>
      <div className="mb-4 grid grid-cols-4 rounded-sy-lg bg-sy-bg px-2 py-3">
        <StarRating label="taste" value={subRatings.taste} />
        <StarRating label="value" value={subRatings.value} />
        <StarRating label="environment" value={subRatings.environment} />
        <StarRating label="service" value={subRatings.service} />
      </div>

      <div className="flex items-center justify-between rounded-sy-lg border border-sy-border bg-sy-bg p-3">
        <div className="min-w-0 flex-1 pr-3">
          <div className="mb-1 flex items-center gap-1.5 truncate text-sm font-bold text-sy-text">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-sy-primary" />
            {store.name}
          </div>
          <div className="flex min-w-0 items-center gap-1 truncate pl-5 text-[11px] text-sy-text-secondary">
            <span className="truncate">{store.address}</span>
            <span aria-hidden="true">·</span>
            <Clock aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">{copy.storeCard.openHoursTemplate(store.openHours)}</span>
          </div>
        </div>
        <Link
          aria-label={copy.storeCard.goStoreAriaLabel(store.name)}
          className="shrink-0 rounded-sy-full border border-sy-primary bg-sy-bg-card px-3 py-1.5 text-xs font-medium text-sy-primary"
          href={`/store/${store.id}`}
        >
          {copy.storeCard.goStoreLabel}
        </Link>
      </div>
    </div>
  );
}
