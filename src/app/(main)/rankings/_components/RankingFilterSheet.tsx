'use client';

import { Popup } from 'antd-mobile';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';

export type RankingFilterKey = 'category' | 'tags' | 'price' | 'school' | 'scope' | 'type';
export type RankingFilterState = Record<RankingFilterKey, string>;

const FILTER_KEYS: RankingFilterKey[] = ['category', 'tags', 'price', 'school', 'scope', 'type'];

const filterCopy = appCopy.rankingPage.filter;

export const DEFAULT_RANKING_FILTERS: RankingFilterState = {
  category: filterCopy.allOption,
  tags: filterCopy.allOption,
  price: filterCopy.allOption,
  school: filterCopy.allOption,
  scope: filterCopy.allOption,
  type: filterCopy.allOption,
};

type FilterGroupProps = {
  label: string;
  options: readonly string[];
  selected: string;
  onSelect: (value: string) => void;
};

function FilterGroup({ label, options, selected, onSelect }: FilterGroupProps) {
  return (
    <div>
      <h4 className="mb-3 text-sm font-medium text-sy-text">{label}</h4>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected === option;
          return (
            <button
              className={`rounded-sy-md px-4 py-2 text-xs transition-colors ${
                active
                  ? 'border border-sy-primary bg-sy-primary-light text-sy-primary'
                  : 'border border-sy-border bg-sy-bg-card text-sy-text-secondary'
              }`}
              key={option}
              onClick={() => {
                onSelect(option);
              }}
              type="button"
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type RankingFilterSheetProps = {
  visible: boolean;
  filters: RankingFilterState;
  onApply: (filters: RankingFilterState) => void;
  onClose: () => void;
};

export function RankingFilterSheet({
  visible,
  filters,
  onApply,
  onClose,
}: RankingFilterSheetProps) {
  const [draftFilters, setDraftFilters] = useState<RankingFilterState>(filters);

  useEffect(() => {
    if (visible) {
      setDraftFilters(filters);
    }
  }, [filters, visible]);

  return (
    <Popup
      bodyStyle={{
        borderTopLeftRadius: 'var(--sy-radius-xl)',
        borderTopRightRadius: 'var(--sy-radius-xl)',
        maxHeight: '80vh',
      }}
      onMaskClick={() => {
        onClose();
      }}
      visible={visible}
    >
      <div className="flex h-full flex-col bg-sy-bg p-4">
        <div className="mb-6 text-center text-lg font-bold text-sy-text">
          {filterCopy.modalTitle}
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto pb-20">
          {FILTER_KEYS.map((key) => (
            <FilterGroup
              key={key}
              label={filterCopy.groups[key]}
              onSelect={(value) => {
                setDraftFilters((prev) => ({ ...prev, [key]: value }));
              }}
              options={filterCopy.options[key]}
              selected={draftFilters[key]}
            />
          ))}
        </div>
        <div className="absolute bottom-0 left-0 flex w-full gap-3 border-t border-sy-border bg-sy-bg-card p-4">
          <button
            className="flex-1 rounded-sy-full border border-sy-border py-2.5 text-sm font-medium text-sy-text-secondary"
            onClick={() => {
              setDraftFilters(DEFAULT_RANKING_FILTERS);
            }}
            type="button"
          >
            {filterCopy.reset}
          </button>
          <button
            className="flex-1 rounded-sy-full bg-sy-primary py-2.5 text-sm font-medium text-sy-primary-foreground"
            onClick={() => {
              onApply(draftFilters);
              onClose();
            }}
            type="button"
          >
            {filterCopy.done}
          </button>
        </div>
      </div>
    </Popup>
  );
}
