import { ChevronRight, Flame, ImageOff, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { ShopRankingItem } from '@/types/ranking';
import { RankBadge } from './RankBadge';

type ShopRankingCardProps = {
  shop: ShopRankingItem;
};

const copy = appCopy.rankingPage;

export function ShopRankingCard({ shop }: ShopRankingCardProps) {
  const description = shop.addressText;

  return (
    <Link
      aria-label={copy.enterShopAriaLabel(shop.name)}
      className="relative flex items-start gap-2 rounded-sy-lg bg-sy-bg-card p-2 pr-7 shadow-sy-sm ring-1 ring-sy-border transition-colors hover:bg-sy-primary-light/40"
      href={`/store/${shop.id}`}
    >
      <RankBadge rank={shop.rank} />

      <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-sy-md bg-sy-border">
        {shop.coverUrl ? (
          <Image
            alt={copy.shopCoverAltTemplate(shop.name)}
            className="object-cover"
            fill
            sizes="76px"
            src={shop.coverUrl}
          />
        ) : (
          <ImageOff className="size-5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <h3 className="min-w-0 truncate text-sm font-bold text-sy-text">{shop.name}</h3>
          {shop.shopTagText ? (
            <span className="shrink-0 rounded-sy-full bg-sy-primary-light px-1.5 py-0.5 text-[10px] leading-none text-sy-primary">
              {shop.shopTagText}
            </span>
          ) : null}
          {shop.isVerified ? (
            <span className="shrink-0 rounded-sy-full bg-sy-success-light px-1.5 py-0.5 text-[10px] leading-none text-sy-success">
              {copy.verifiedLabel}
            </span>
          ) : null}
        </div>

        <div className="mt-1 flex items-center gap-3 overflow-hidden text-[11px] whitespace-nowrap text-sy-text-secondary">
          {typeof shop.ratingScore === 'number' ? (
            <span className="flex items-center font-medium text-sy-rank-gold">
              <Star
                aria-hidden="true"
                className="mr-0.5 size-3 fill-sy-rank-gold stroke-sy-rank-gold"
                strokeWidth={2}
              />
              {shop.ratingScore}
            </span>
          ) : null}
          {shop.perCapitaText ? <span>{copy.priceTemplate(shop.perCapitaText)}</span> : null}
          {typeof shop.reviewCount === 'number' ? (
            <span>{copy.evaluateCountTemplate(shop.reviewCount)}</span>
          ) : null}
        </div>

        {description ? (
          <p className="mt-1 truncate text-[11px] leading-4 text-sy-text-secondary">
            {description}
          </p>
        ) : null}

        {shop.labels && shop.labels.length > 0 ? (
          <div className="mt-1 flex gap-1 overflow-hidden">
            {shop.labels.slice(0, 3).map((label) => (
              <span
                className="shrink-0 rounded-sy-full border border-sy-border bg-sy-bg-card px-2 py-0.5 text-[10px] leading-4 text-sy-warning"
                key={label}
              >
                {label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div
        aria-label={copy.finalScoreAriaLabel(shop.finalScore)}
        className="flex shrink-0 items-center gap-0.5 pt-0.5 text-sm font-bold text-sy-primary"
      >
        <Flame aria-hidden="true" className="size-3" strokeWidth={2} />
        <span>{shop.finalScore}</span>
      </div>

      <ChevronRight
        aria-hidden="true"
        className="absolute top-1/2 right-1.5 size-4 -translate-y-1/2 text-sy-text-placeholder"
        strokeWidth={2}
      />
    </Link>
  );
}
