'use client';

import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';

type SearchSuggestionsProps = {
  recentSearches: string[];
  onSelect: (keyword: string) => void;
  onClear: () => void;
  showIllustration?: boolean;
};

export function SearchSuggestions({
  recentSearches,
  onSelect,
  onClear,
  showIllustration = true,
}: SearchSuggestionsProps) {
  const copy = appCopy.searchPage.history;

  return (
    <section className="flex flex-1 flex-col">
      {recentSearches.length > 0 && (
        <div className="px-5 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-sy-text">{copy.title}</h2>
            <button
              aria-label={copy.clearAriaLabel}
              className="p-1 text-sy-text-placeholder hover:text-sy-text-secondary"
              onClick={onClear}
              type="button"
            >
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={2} />
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {recentSearches.map((keyword) => (
              <li key={keyword}>
                <button
                  className="rounded-sy-full bg-sy-bg-card px-3 py-1.5 text-[13px] text-sy-text shadow-sy-sm active:scale-95"
                  onClick={() => {
                    onSelect(keyword);
                  }}
                  type="button"
                >
                  {keyword}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showIllustration ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <Image
            alt={recentSearches.length === 0 ? copy.emptyAlt : copy.suggestionsAlt}
            className="size-40 object-contain opacity-80"
            height={160}
            src="/assets/illustrations/search/search-suggestions.webp"
            width={160}
          />
          {recentSearches.length === 0 && (
            <p className="text-[14px] text-sy-text-secondary">{copy.emptyMessage}</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
