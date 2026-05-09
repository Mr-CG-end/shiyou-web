'use client';

import { useState } from 'react';
import { homeReviewCategories } from '@/content/mock/mobile-home';
import type { ReviewCategoryKey } from '@/content/mock/mobile-home';

export function HomeCategoryChips() {
  const [activeKey, setActiveKey] = useState<ReviewCategoryKey>('hot');

  return (
    <nav aria-label="帖子分类筛选" className="px-4">
      <ul className="-mx-4 flex snap-x snap-proximity gap-2.5 overflow-x-auto overflow-y-hidden px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {homeReviewCategories.map((item) => {
          const active = item.id === activeKey;
          return (
            <li className="shrink-0 snap-start scroll-ml-4" key={item.id}>
              <button
                aria-pressed={active}
                className={`inline-flex h-9 items-center rounded-sy-lg px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sy-primary text-sy-primary-foreground'
                    : 'bg-sy-bg-card text-sy-text-secondary hover:text-sy-text'
                }`}
                onClick={() => {
                  setActiveKey(item.id);
                }}
                type="button"
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
