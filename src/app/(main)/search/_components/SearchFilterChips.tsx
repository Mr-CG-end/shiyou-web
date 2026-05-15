'use client';

import { appCopy } from '@/content/copy';
import type { SearchResultType } from '@/types/search';

type SearchFilterChipsProps = {
  resultType: SearchResultType;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
};

export function SearchFilterChips({
  resultType,
  activeFilter,
  onFilterChange,
}: SearchFilterChipsProps) {
  const copy = appCopy.searchPage.filters;
  const filters = resultType === 'posts' ? copy.posts : copy.shops;

  return (
    <div className="no-scrollbar overflow-x-auto bg-sy-bg py-3 pr-5 pl-5">
      <ul className="flex items-center gap-2">
        {filters.map((filter) => {
          const isActive = filter === activeFilter;
          return (
            <li className="shrink-0" key={filter}>
              <button
                className={`rounded-sy-full border px-3 py-1 text-[13px] transition-colors ${
                  isActive
                    ? 'border-sy-primary bg-sy-primary-light text-sy-primary'
                    : 'border-sy-bg-card bg-sy-bg-card text-sy-text-secondary'
                }`}
                onClick={() => {
                  onFilterChange(filter);
                }}
                type="button"
              >
                {filter}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
