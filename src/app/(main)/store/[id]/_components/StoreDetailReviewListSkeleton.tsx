import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.reviewSection;

const SKELETON_REVIEW_KEYS = ['initial-review-1', 'initial-review-2'] as const;
const SKELETON_IMAGE_KEYS = ['image-1', 'image-2', 'image-3'] as const;

export function StoreDetailReviewListSkeleton() {
  return (
    <output aria-label={copy.loadingAriaLabel} className="block">
      <ul aria-hidden="true" className="mt-2 divide-y divide-sy-border">
        {SKELETON_REVIEW_KEYS.map((key) => (
          <li className="py-3" key={key}>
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
    </output>
  );
}
