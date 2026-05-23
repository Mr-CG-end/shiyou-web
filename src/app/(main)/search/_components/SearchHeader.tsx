'use client';

import { Search, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { appCopy } from '@/content/copy';

type SearchHeaderProps = {
  keyword: string;
  onKeywordChange: (val: string) => void;
  onSearch: (val: string) => void;
};

export function SearchHeader({ keyword, onKeywordChange, onSearch }: SearchHeaderProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const copy = appCopy.searchPage;

  const handleCancel = () => {
    if (document.referrer) {
      const referrerUrl = new URL(document.referrer);

      if (referrerUrl.origin === window.location.origin) {
        router.back();
        return;
      }
    }

    router.replace('/');
  };

  const handleClear = () => {
    onKeywordChange('');
    inputRef.current?.focus();
  };

  return (
    <header className="sticky top-0 z-50 bg-sy-bg px-5 pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">
      <div className="flex items-center gap-3">
        <form
          className="flex h-9 flex-1 items-center gap-2 rounded-sy-full bg-sy-bg-card px-4 shadow-sy-sm"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch(keyword);
          }}
        >
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 text-sy-text-secondary"
            strokeWidth={2}
          />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-[14px] text-sy-text placeholder:text-sy-text-placeholder focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            onChange={(e) => {
              onKeywordChange(e.target.value);
            }}
            placeholder={copy.inputPlaceholder}
            type="search"
            value={keyword}
          />
          {keyword ? (
            <button
              aria-label={copy.inputClearAriaLabel}
              className="shrink-0 text-sy-text-placeholder hover:text-sy-text-secondary"
              onClick={handleClear}
              type="button"
            >
              <XCircle aria-hidden="true" className="size-4" strokeWidth={2} />
            </button>
          ) : null}
        </form>
        <button
          className="shrink-0 text-[15px] font-medium text-sy-text-secondary"
          onClick={handleCancel}
          type="button"
        >
          {copy.cancel}
        </button>
      </div>
    </header>
  );
}
