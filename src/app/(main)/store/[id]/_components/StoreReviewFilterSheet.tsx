'use client';

import { Popup } from 'antd-mobile';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';
import { STORE_DETAIL_DEFAULT_FILTERS, STORE_DETAIL_DEFAULT_SORT } from '../store-detail-state';
import type { StoreDetailFilters, StoreDetailSort } from '../store-detail-state';

const copy = appCopy.storeDetailPage.filterSheet;
const { filterChips, sortChips } = appCopy.storeDetailPage.reviewSection;

type StoreReviewFilterSheetProps = {
  visible: boolean;
  sort: StoreDetailSort;
  filters: StoreDetailFilters;
  onClose: () => void;
  onConfirm: (next: { sort: StoreDetailSort; filters: StoreDetailFilters }) => void;
};

export function StoreReviewFilterSheet({
  visible,
  sort,
  filters,
  onClose,
  onConfirm,
}: StoreReviewFilterSheetProps) {
  const [draftSort, setDraftSort] = useState<StoreDetailSort>(sort);
  const [draftFilters, setDraftFilters] = useState<StoreDetailFilters>(filters);

  // 每次打开半屏面板时，把当前生效值同步为草稿态；关闭/取消不会写回，符合 spec 的提交语义。
  useEffect(() => {
    if (visible) {
      setDraftSort(sort);
      setDraftFilters(filters);
    }
  }, [filters, sort, visible]);

  return (
    <Popup
      bodyStyle={{
        borderTopLeftRadius: 'var(--sy-radius-xl)',
        borderTopRightRadius: 'var(--sy-radius-xl)',
        maxHeight: '70vh',
      }}
      onMaskClick={onClose}
      visible={visible}
    >
      <div className="flex flex-col bg-sy-bg-card pt-4 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <header className="relative px-4 pb-3">
          <h2 className="text-center text-[16px] font-bold text-sy-text">{copy.title}</h2>
          <button
            aria-label={copy.closeLabel}
            className="absolute top-1/2 right-3 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-sy-full text-sy-text-placeholder"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </button>
        </header>

        <div className="space-y-5 px-4 pb-4">
          <div>
            <h3 className="mb-2 text-[13px] font-medium text-sy-text">{copy.sortGroupLabel}</h3>
            <div className="flex flex-wrap gap-2">
              {sortChips.map((label) => {
                const active = draftSort === label;
                return (
                  <button
                    aria-pressed={active}
                    className={`rounded-sy-full border px-3 py-1.5 text-[12px] transition-colors ${
                      active
                        ? 'border-sy-primary bg-sy-primary-light text-sy-primary'
                        : 'border-sy-border bg-sy-bg-card text-sy-text-secondary'
                    }`}
                    key={label}
                    onClick={() => {
                      setDraftSort(label);
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-[13px] font-medium text-sy-text">{copy.filterGroupLabel}</h3>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'hasImage' as const, label: filterChips.hasImage },
                  { key: 'verifiedOnly' as const, label: filterChips.verifiedOnly },
                ] satisfies { key: keyof StoreDetailFilters; label: string }[]
              ).map(({ key, label }) => {
                const active = draftFilters[key];
                return (
                  <button
                    aria-pressed={active}
                    className={`rounded-sy-full border px-3 py-1.5 text-[12px] transition-colors ${
                      active
                        ? 'border-sy-primary bg-sy-primary-light text-sy-primary'
                        : 'border-sy-border bg-sy-bg-card text-sy-text-secondary'
                    }`}
                    key={key}
                    onClick={() => {
                      setDraftFilters((prev) => ({ ...prev, [key]: !prev[key] }));
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="flex gap-3 border-t border-sy-border px-4 pt-3">
          <button
            className="flex-1 rounded-sy-full border border-sy-border bg-sy-bg-card py-2.5 text-[14px] font-medium text-sy-text-secondary"
            onClick={() => {
              setDraftSort(STORE_DETAIL_DEFAULT_SORT);
              setDraftFilters(STORE_DETAIL_DEFAULT_FILTERS);
            }}
            type="button"
          >
            {copy.reset}
          </button>
          <button
            className="flex-1 rounded-sy-full bg-sy-primary py-2.5 text-[14px] font-medium text-sy-primary-foreground"
            onClick={() => {
              onConfirm({ sort: draftSort, filters: draftFilters });
            }}
            type="button"
          >
            {copy.confirm}
          </button>
        </footer>
      </div>
    </Popup>
  );
}
