import { Star } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { MOCK_SHOP_RANKING_DATA } from '@/content/mock/ranking';
import { RankingCardShell, RankingMedia } from './RankingCardParts';

type ShopRanking = (typeof MOCK_SHOP_RANKING_DATA)[number];

type ShopRankingCardProps = {
  shop: ShopRanking;
};

const copy = appCopy.rankingPage;

export function ShopRankingCard({ shop }: ShopRankingCardProps) {
  const extraBadge = 'extraBadge' in shop ? shop.extraBadge : undefined;

  return (
    <RankingCardShell
      ariaLabel={copy.enterShopAriaLabel(shop.name)}
      href={`/store/${shop.id}`}
      media={<RankingMedia alt={copy.shopCoverAltTemplate(shop.name)} src={shop.coverUrl} />}
      rank={shop.rank}
      score={shop.finalScore}
    >
      <div className="min-w-0">
        <h3 className="truncate pr-1 text-sm font-bold text-sy-text">{shop.name}</h3>

        <div className="mt-0.5 flex items-center gap-1 overflow-hidden text-[10px]">
          <span className="shrink-0 rounded-sy-full bg-sy-primary-light px-1.5 py-0.5 text-sy-primary">
            {shop.scopeStr}
          </span>
          {extraBadge ? (
            <span className="shrink-0 rounded-sy-full bg-sy-tag-bg-senior px-1.5 py-0.5 text-sy-tag-text-senior">
              {extraBadge}
            </span>
          ) : null}
        </div>

        <p className="mt-0.5 truncate text-[11px] text-sy-text-secondary">{shop.schoolStr}</p>

        <div className="mt-1 flex items-center gap-1.5 overflow-hidden text-[11px] whitespace-nowrap text-sy-text-secondary">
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

        <div className="mt-1 flex gap-1 overflow-hidden">
          {shop.tags.slice(0, 3).map((tag) => (
            <span
              className="shrink-0 rounded-sy-full border border-sy-tag-bg-junior bg-sy-bg-card px-1.5 py-0.5 text-[10px] text-sy-tag-text-junior"
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </RankingCardShell>
  );
}
