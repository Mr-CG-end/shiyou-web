'use client';

import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { SearchResultType, SearchReviewSort } from '@/types/search';

type SearchShopSubTab = 'comprehensive' | 'rating' | 'nearby';

type SearchResultNavProps = {
  resultType: SearchResultType;
  onTypeChange: (type: SearchResultType) => void;
  sort: SearchReviewSort;
  onSortChange: (sort: SearchReviewSort) => void;
};

export function SearchResultNav({
  resultType,
  onTypeChange,
  sort,
  onSortChange,
}: SearchResultNavProps) {
  const copy = appCopy.searchPage.tabs;
  const subTabCopy = appCopy.searchPage.subTabs;
  const [shopSubTab, setShopSubTab] = useState<SearchShopSubTab>('comprehensive');
  const postSubTabs: { key: SearchReviewSort; label: string }[] = [
    { key: 'comprehensive', label: subTabCopy.posts.comprehensive },
    { key: 'latest', label: subTabCopy.posts.latest },
    { key: 'hot', label: subTabCopy.posts.hot },
  ];
  const shopSubTabs: { key: SearchShopSubTab; label: string }[] = [
    { key: 'comprehensive', label: subTabCopy.shops.comprehensive },
    { key: 'rating', label: subTabCopy.shops.rating },
    { key: 'nearby', label: subTabCopy.shops.nearby },
  ];

  return (
    <nav className="border-b border-sy-bg-card bg-sy-bg">
      <div className="px-5 pt-2">
        <div className="relative flex">
          <button
            className="flex-1 pt-2 pb-2 text-center text-[15px] font-medium"
            onClick={() => {
              onTypeChange('posts');
            }}
            type="button"
          >
            <span
              className={`transition-colors ${
                resultType === 'posts' ? 'text-sy-primary' : 'text-sy-text-secondary'
              }`}
            >
              {copy.posts}
            </span>
          </button>
          <button
            className="flex-1 pt-2 pb-2 text-center text-[15px] font-medium"
            onClick={() => {
              onTypeChange('shops');
            }}
            type="button"
          >
            <span
              className={`transition-colors ${
                resultType === 'shops' ? 'text-sy-primary' : 'text-sy-text-secondary'
              }`}
            >
              {copy.shops}
            </span>
          </button>
          {/* 随分栏平滑滑动的下划线指示器 */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 flex h-0.5 w-1/2 justify-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              resultType === 'posts' ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            <span className="h-0.5 w-6 rounded-full bg-sy-primary" />
          </span>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto px-5 pt-3 pb-2.5">
        {resultType === 'posts'
          ? postSubTabs.map((tab) => {
              const active = sort === tab.key;
              return (
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'shrink-0 rounded-sy-full border border-sy-primary bg-sy-primary-light px-3.5 py-1.5 text-[12px] font-medium text-sy-primary transition-all duration-150 active:scale-95'
                      : 'shrink-0 rounded-sy-full border border-sy-border bg-sy-bg-card px-3.5 py-1.5 text-[12px] font-medium text-sy-text-secondary transition-all duration-150 active:scale-95'
                  }
                  key={tab.key}
                  onClick={() => {
                    onSortChange(tab.key);
                  }}
                  type="button"
                >
                  {tab.label}
                </button>
              );
            })
          : shopSubTabs.map((tab) => {
              const active = shopSubTab === tab.key;
              return (
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'shrink-0 rounded-sy-full border border-sy-primary bg-sy-primary-light px-3.5 py-1.5 text-[12px] font-medium text-sy-primary transition-all duration-150 active:scale-95'
                      : 'shrink-0 rounded-sy-full border border-sy-border bg-sy-bg-card px-3.5 py-1.5 text-[12px] font-medium text-sy-text-secondary transition-all duration-150 active:scale-95'
                  }
                  key={tab.key}
                  onClick={() => {
                    setShopSubTab(tab.key);
                  }}
                  type="button"
                >
                  {tab.label}
                </button>
              );
            })}
      </div>
    </nav>
  );
}
