import { appCopy } from '@/content/copy';

type TopRank = 1 | 2 | 3;

const TOP_RANK_STYLES: Record<TopRank, { gradient: string; shadow: string; ribbon: string }> = {
  1: {
    gradient: 'from-sy-rank-gold to-sy-rank-gold',
    shadow: 'shadow-sy-md',
    ribbon: 'bg-sy-rank-gold',
  },
  2: {
    gradient: 'from-sy-rank-silver to-sy-rank-silver',
    shadow: 'shadow-sy-sm',
    ribbon: 'bg-sy-rank-silver',
  },
  3: {
    gradient: 'from-sy-rank-bronze to-sy-rank-bronze',
    shadow: 'shadow-sy-sm',
    ribbon: 'bg-sy-rank-bronze',
  },
};

const rankCopy = appCopy.rankingPage;

type RankBadgeProps = {
  rank: number;
};

export function RankBadge({ rank }: RankBadgeProps) {
  if (rank !== 1 && rank !== 2 && rank !== 3) {
    return (
      <div
        aria-label={rankCopy.rankBadgeAriaLabel(rank)}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sy-full bg-sy-border text-xs font-bold text-sy-text-secondary"
      >
        {rank}
      </div>
    );
  }

  const { gradient, shadow, ribbon } = TOP_RANK_STYLES[rank];

  return (
    <div
      aria-label={rankCopy.rankBadgeAriaLabel(rank)}
      className="relative flex h-8 w-6 shrink-0 flex-col items-center"
    >
      <div
        aria-hidden="true"
        className={`absolute top-3 h-[18px] w-[14px] ${ribbon}`}
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 75%, 0 100%)' }}
      />
      <div
        className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-sy-full bg-linear-to-br text-[11px] font-bold text-white shadow-sy-md ring-1 ring-white/50 ${gradient} ${shadow}`}
      >
        {rank}
      </div>
    </div>
  );
}
