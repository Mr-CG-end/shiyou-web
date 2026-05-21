import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.hotTags;
const HOT_TAG_DISPLAY_LIMIT = 8;

export function StoreHotTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) {
    return null;
  }
  const visibleTags = tags.slice(0, HOT_TAG_DISPLAY_LIMIT);

  return (
    <section
      aria-label={copy.ariaLabel}
      className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm"
    >
      <h2 className="mb-2.5 text-[14px] font-bold text-sy-text">{copy.sectionTitle}</h2>
      <ul className="flex flex-wrap gap-2">
        {visibleTags.map((tag) => (
          <li key={tag}>
            <span className="inline-flex items-center rounded-sy-full bg-sy-primary-light px-2.5 py-1 text-[12px] font-medium text-sy-primary">
              {tag}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
