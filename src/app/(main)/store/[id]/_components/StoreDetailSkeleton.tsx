import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.states;

const SKELETON_SCORE_KEYS = [
  'score-rating',
  'score-review',
  'score-verified',
  'score-recent',
] as const;
const SKELETON_INFO_ROW_KEYS = ['info-address', 'info-hours', 'info-category'] as const;
const SKELETON_HOT_TAG_KEYS = ['hot-tag-1', 'hot-tag-2', 'hot-tag-3', 'hot-tag-4'] as const;
const SKELETON_FILTER_CHIP_KEYS = [
  'filter-chip-1',
  'filter-chip-2',
  'filter-chip-3',
  'filter-chip-4',
] as const;
const SKELETON_REVIEW_KEYS = ['skeleton-review-1', 'skeleton-review-2'] as const;
const SKELETON_IMAGE_KEYS = ['image-1', 'image-2', 'image-3'] as const;

export function StoreDetailSkeleton() {
  return (
    <output aria-label={copy.loadingAriaLabel} className="block">
      {/* hero + summary card */}
      <div className="bg-sy-bg-card pb-3">
        <div className="aspect-video w-full animate-pulse bg-sy-border" />
        <div className="mx-3 -mt-3 rounded-sy-lg bg-sy-bg-card px-4 pt-4 pb-3 shadow-sy-sm">
          <div className="h-5 w-2/3 animate-pulse rounded-sy-sm bg-sy-border" />
          <div className="mt-2 h-3 w-1/2 animate-pulse rounded-sy-sm bg-sy-border" />
          <div className="mt-2 h-3 w-1/3 animate-pulse rounded-sy-sm bg-sy-border" />
          <div className="mt-3 h-10 w-full animate-pulse rounded-sy-full bg-sy-border" />
        </div>
      </div>

      {/* score overview */}
      <div className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-3 py-4 shadow-sy-sm">
        <div className="grid grid-cols-4 gap-2">
          {SKELETON_SCORE_KEYS.map((key) => (
            <div className="flex flex-col items-center gap-1.5" key={key}>
              <div className="h-5 w-10 animate-pulse rounded-sy-sm bg-sy-border" />
              <div className="h-3 w-8 animate-pulse rounded-sy-sm bg-sy-border" />
            </div>
          ))}
        </div>
      </div>

      {/* info */}
      <div className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm">
        <div className="h-4 w-1/4 animate-pulse rounded-sy-sm bg-sy-border" />
        <div className="mt-3 space-y-2">
          {SKELETON_INFO_ROW_KEYS.map((key) => (
            <div className="h-3 w-full animate-pulse rounded-sy-sm bg-sy-border" key={key} />
          ))}
        </div>
      </div>

      {/* hot tags */}
      <div className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm">
        <div className="h-4 w-1/3 animate-pulse rounded-sy-sm bg-sy-border" />
        <div className="mt-3 flex flex-wrap gap-2">
          {SKELETON_HOT_TAG_KEYS.map((key) => (
            <div className="h-6 w-20 animate-pulse rounded-sy-full bg-sy-border" key={key} />
          ))}
        </div>
      </div>

      {/* reviews */}
      <div className="mt-3 px-3">
        <div className="mb-2 h-4 w-1/3 animate-pulse rounded-sy-sm bg-sy-border" />
        <div className="mb-3 flex gap-2">
          {SKELETON_FILTER_CHIP_KEYS.map((key) => (
            <div className="h-6 w-14 animate-pulse rounded-sy-full bg-sy-border" key={key} />
          ))}
        </div>
        <ul aria-hidden="true" className="space-y-3">
          {SKELETON_REVIEW_KEYS.map((key) => (
            <li className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm" key={key}>
              <div className="flex items-center gap-2">
                <div className="size-9 animate-pulse rounded-sy-full bg-sy-border" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-1/3 animate-pulse rounded-sy-sm bg-sy-border" />
                  <div className="h-3 w-1/4 animate-pulse rounded-sy-sm bg-sy-border" />
                </div>
              </div>
              <div className="mt-2 h-3 w-full animate-pulse rounded-sy-sm bg-sy-border" />
              <div className="mt-1.5 h-3 w-3/4 animate-pulse rounded-sy-sm bg-sy-border" />
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {SKELETON_IMAGE_KEYS.map((imageKey) => (
                  <div
                    className="aspect-square animate-pulse rounded-sy-md bg-sy-border"
                    key={imageKey}
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </output>
  );
}
