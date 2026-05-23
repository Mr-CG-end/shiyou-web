import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';

const copy = appCopy.storeDetailPage.scoreOverview;

export function StoreScoreOverview({
  scoreOverview,
}: {
  scoreOverview: StoreDetailData['scoreOverview'];
}) {
  const cells: { label: string; value: string }[] = [
    { label: copy.ratingLabel, value: scoreOverview.rating.toFixed(1) },
    {
      label: copy.reviewCountLabel,
      value: copy.reviewCountTemplate(scoreOverview.reviewsCount),
    },
    {
      label: copy.verifiedRateLabel,
      value: copy.verifiedRateTemplate(scoreOverview.verifiedPercent),
    },
    {
      label: copy.recentReviewsLabel,
      value: copy.recentReviewsTemplate(scoreOverview.recentReviewsCount),
    },
  ];

  return (
    <section
      aria-label={copy.ariaLabel}
      className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-3 py-4 shadow-sy-sm"
    >
      <ul className="grid grid-cols-4 divide-x divide-sy-border">
        {cells.map((cell) => (
          <li className="flex flex-col items-center justify-center gap-1" key={cell.label}>
            <span className="text-[18px] font-bold text-sy-primary">{cell.value}</span>
            <span className="text-[11px] text-sy-text-secondary">{cell.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
