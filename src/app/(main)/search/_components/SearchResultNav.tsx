'use client';

import { appCopy } from '@/content/copy';
import type { SearchResultType } from '@/types/search';

type SearchResultNavProps = {
  resultType: SearchResultType;
  onTypeChange: (type: SearchResultType) => void;
};

export function SearchResultNav({ resultType, onTypeChange }: SearchResultNavProps) {
  const copy = appCopy.searchPage.tabs;

  return (
    <div className="flex border-b border-sy-bg-card bg-sy-bg px-5 pt-2">
      <button
        className="relative flex-1 pt-2 pb-3 text-center text-[15px] font-medium"
        onClick={() => {
          onTypeChange('posts');
        }}
        type="button"
      >
        <span className={resultType === 'posts' ? 'text-sy-primary' : 'text-sy-text-secondary'}>
          {copy.posts}
        </span>
        {resultType === 'posts' && (
          <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-sy-primary" />
        )}
      </button>
      <button
        className="relative flex-1 pt-2 pb-3 text-center text-[15px] font-medium"
        onClick={() => {
          onTypeChange('shops');
        }}
        type="button"
      >
        <span className={resultType === 'shops' ? 'text-sy-primary' : 'text-sy-text-secondary'}>
          {copy.shops}
        </span>
        {resultType === 'shops' && (
          <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-sy-primary" />
        )}
      </button>
    </div>
  );
}
