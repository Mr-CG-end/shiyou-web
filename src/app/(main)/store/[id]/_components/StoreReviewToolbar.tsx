import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.reviewSection;

type StoreReviewToolbarProps = {
  totalReviewsCount: number;
};

export function StoreReviewToolbar({ totalReviewsCount }: StoreReviewToolbarProps) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[15px] font-bold text-sy-text">{copy.sectionTitle}</h2>
        <span className="text-[11px] text-sy-text-placeholder">
          {copy.countTemplate(totalReviewsCount)}
        </span>
      </div>
    </header>
  );
}
