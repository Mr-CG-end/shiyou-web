import { ChevronRight, Flame, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { MOCK_SHOP_RANKING_DATA } from '@/content/mock/ranking';
import { RankBadge } from './RankBadge';

type ShopRanking = (typeof MOCK_SHOP_RANKING_DATA)[number];

type ShopRankingCardProps = {
  shop: ShopRanking;
};

const copy = appCopy.rankingPage;

export function ShopRankingCard({ shop }: ShopRankingCardProps) {
  const extraBadge = 'extraBadge' in shop ? shop.extraBadge : undefined;

  return (
    <Link
      aria-label={copy.enterShopAriaLabel(shop.name)}
      className="relative flex items-stretch gap-3 rounded-sy-xl bg-sy-bg-card p-3 shadow-sy-sm ring-1 ring-sy-border transition-colors hover:bg-sy-primary-light/40"
      href={`/store/${shop.id}`}
    >
      <RankBadge rank={shop.rank} />

      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-sy-md bg-sy-border">
        <Image
          alt={copy.shopCoverAltTemplate(shop.name)}
          className="object-cover"
          fill
          sizes="72px"
          src={shop.coverUrl}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between">
          <h3 className="max-w-[150px] truncate pr-2 text-sm font-bold text-sy-text">
            {shop.name}
          </h3>
          <div
            aria-label={copy.finalScoreAriaLabel(shop.finalScore)}
            className="flex items-center gap-0.5 font-bold text-sy-primary"
          >
            <Flame aria-hidden="true" className="size-3" strokeWidth={2} />
            <span>{shop.finalScore}</span>
          </div>
        </div>

        <div className="mt-1 flex items-center gap-1 text-[10px]">
          <span className="rounded-sy-full bg-sy-primary-light px-2 py-0.5 text-sy-primary">
            {shop.scopeStr}
          </span>
          {extraBadge ? (
            <span className="rounded-sy-full bg-sy-tag-bg-senior px-2 py-0.5 text-sy-tag-text-senior">
              {extraBadge}
            </span>
          ) : null}
        </div>

        <p className="mt-1 truncate text-[11px] text-sy-text-secondary">{shop.schoolStr}</p>

        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-sy-text-secondary">
          <span className="flex items-center font-medium text-sy-rank-gold">
            <Star
              aria-hidden="true"
              className="mr-0.5 size-3 fill-sy-rank-gold stroke-sy-rank-gold"
              strokeWidth={2}
            />
            {shop.score}
          </span>
          <span>{copy.priceTemplate(shop.price)}</span>
          <span>{copy.evaluateCountTemplate(shop.reviewCount)}</span>
          <span>{copy.verifiedPercentTemplate(shop.verifiedPercent)}</span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {shop.tags.map((tag) => (
            <span
              className="rounded-sy-full bg-sy-tag-bg-junior px-2 py-0.5 text-[10px] text-sy-tag-text-junior"
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <ChevronRight
        aria-hidden="true"
        className="absolute top-1/2 right-1 size-4 -translate-y-1/2 text-sy-text-placeholder"
        strokeWidth={2}
      />
    </Link>
  );
}
