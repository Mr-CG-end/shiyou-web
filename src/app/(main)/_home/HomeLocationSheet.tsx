'use client';

import { Popup } from 'antd-mobile';
import { Check, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getSchools } from '@/libs/api/school';
import type { SchoolOption } from '@/libs/api/school';
import { useHomeData } from './HomeDataContext';

type SchoolsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; schools: SchoolOption[] }
  | { status: 'error' };

const copy = appCopy.homePage.location;

function noopCleanup(): void {
  /* no-op cleanup used when the sheet is closed */
}

export function HomeLocationSheet() {
  const {
    closeLocationSheet,
    currentSchool,
    isApplyingSchool,
    isLocationSheetOpen,
    selectManualSchool,
    selectNearestSchool,
  } = useHomeData();
  const titleId = useId();
  const descriptionId = useId();
  const [schools, setSchools] = useState<SchoolsState>({ status: 'idle' });
  const [retryToken, setRetryToken] = useState(0);
  const [selectionError, setSelectionError] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    if (isLocationSheetOpen) {
      setSearchKeyword('');
    }
  }, [isLocationSheetOpen]);

  const displayedSchools = useMemo(() => {
    if (schools.status !== 'success') {
      return [];
    }

    const uniqueSchools: SchoolOption[] = [];
    const seenNames = new Set<string>();
    for (const school of schools.schools) {
      if (!seenNames.has(school.name)) {
        seenNames.add(school.name);
        uniqueSchools.push(school);
      }
    }

    if (!searchKeyword.trim()) {
      return uniqueSchools;
    }

    const lowerKeyword = searchKeyword.toLowerCase();
    return uniqueSchools.filter((school) => school.name.toLowerCase().includes(lowerKeyword));
  }, [schools, searchKeyword]);

  useEffect(() => {
    if (!isLocationSheetOpen) {
      return noopCleanup;
    }
    let active = true;
    setSelectionError('');
    setSchools({ status: 'loading' });
    void (async () => {
      const result = await getSchools();
      if (!active) {
        return;
      }
      setSchools(result.ok ? { status: 'success', schools: result.data } : { status: 'error' });
    })();
    return () => {
      active = false;
    };
  }, [isLocationSheetOpen, retryToken]);

  const handleAutoLocate = async () => {
    setSelectionError('');
    const result = await selectNearestSchool();
    if (!result.ok) {
      setSelectionError(result.message);
    }
  };

  const handleManualSelect = async (school: SchoolOption) => {
    setSelectionError('');
    await selectManualSchool(school);
  };

  return (
    <Popup
      bodyStyle={{ background: 'transparent' }}
      closeOnMaskClick
      onMaskClick={closeLocationSheet}
      position="bottom"
      visible={isLocationSheetOpen}
    >
      <section
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        className="mx-auto flex h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-t-sy-xl bg-sy-bg-card pt-5 pb-[calc(18px+env(safe-area-inset-bottom))] shadow-sy-lg"
      >
        <div className="flex items-start justify-between gap-3 px-5">
          <div>
            <h2 className="text-[17px] font-bold text-sy-text" id={titleId}>
              {copy.schoolSelectorTitle}
            </h2>
            <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary" id={descriptionId}>
              {copy.schoolSelectorDescription}
            </p>
          </div>
          <button
            aria-label={copy.closeSelectorAriaLabel}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-sy-full text-sy-text-placeholder transition-colors active:bg-sy-primary-light"
            onClick={closeLocationSheet}
            type="button"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="mt-4 px-5">
          <button
            className="flex w-full items-center gap-3 rounded-sy-lg bg-sy-primary-light p-3 text-left ring-1 ring-sy-primary/20 transition-colors active:bg-sy-primary-light/70 disabled:opacity-70"
            disabled={isApplyingSchool}
            onClick={handleAutoLocate}
            type="button"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-sy-full bg-sy-bg-card text-sy-primary shadow-sy-sm">
              <LocateFixed aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-sy-text">
                {isApplyingSchool ? copy.locating : copy.autoLocateAction}
              </span>
              <span className="mt-0.5 block text-[12px] text-sy-text-secondary">
                {copy.autoLocateHint}
              </span>
            </span>
          </button>
          {selectionError ? (
            <p className="mt-2 text-[12px] leading-5 text-sy-error">{selectionError}</p>
          ) : null}
        </div>

        <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden px-5">
          <div className="mb-3 shrink-0">
            <h3 className="text-[13px] font-semibold text-sy-text">{copy.manualSectionTitle}</h3>
            <div className="relative mt-2">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-sy-text-placeholder"
                strokeWidth={2}
              />
              <input
                className="h-9 w-full rounded-sy-full bg-sy-bg pr-4 pl-9 text-[13px] text-sy-text ring-1 ring-sy-border transition-shadow outline-none placeholder:text-sy-text-placeholder focus:ring-sy-primary/50 disabled:opacity-50"
                disabled={schools.status !== 'success'}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                }}
                placeholder={copy.manualSearchPlaceholder}
                type="text"
                value={searchKeyword}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pb-4">
            {schools.status === 'loading' || schools.status === 'idle' ? (
              <ul className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <li key={i}>
                    <div className="flex w-full items-center gap-3 rounded-sy-lg bg-sy-bg p-2.5 ring-1 ring-sy-border">
                      <div className="size-4 shrink-0 animate-pulse rounded-sy-full bg-sy-border" />
                      <div className="h-5 w-2/3 animate-pulse rounded-sy-md bg-sy-border" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            {schools.status === 'error' ? (
              <button
                className="w-full rounded-sy-lg bg-sy-bg p-4 text-center text-[13px] text-sy-error ring-1 ring-sy-border"
                onClick={() => {
                  setRetryToken((token) => token + 1);
                }}
                type="button"
              >
                {copy.schoolListError}
              </button>
            ) : null}
            {schools.status === 'success' && displayedSchools.length > 0 ? (
              <ul className="space-y-2">
                {displayedSchools.map((school) => {
                  const isActive = currentSchool?.schoolId === school.id;
                  return (
                    <li key={school.id}>
                      <button
                        className={`flex w-full items-center gap-3 rounded-sy-lg p-2.5 text-left ring-1 transition-colors disabled:opacity-70 ${
                          isActive
                            ? 'bg-sy-primary-light/30 text-sy-primary ring-sy-primary/40'
                            : 'bg-sy-bg text-sy-text ring-sy-border active:bg-sy-primary-light'
                        }`}
                        disabled={isApplyingSchool}
                        onClick={() => {
                          void handleManualSelect(school);
                        }}
                        type="button"
                      >
                        <MapPin
                          aria-hidden="true"
                          className={`size-4 shrink-0 ${isActive ? 'text-sy-primary' : 'text-sy-text-secondary'}`}
                          strokeWidth={1.8}
                        />
                        <span
                          className={`min-w-0 flex-1 truncate text-[14px] ${isActive ? 'font-semibold' : 'font-medium'}`}
                        >
                          {school.name}
                        </span>
                        {isActive ? (
                          <Check
                            aria-hidden="true"
                            className="size-4 shrink-0 text-sy-primary"
                            strokeWidth={2}
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {schools.status === 'success' && displayedSchools.length === 0 ? (
              <div className="rounded-sy-lg bg-sy-bg p-6 text-center text-[13px] text-sy-text-secondary">
                {copy.manualSearchEmpty}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </Popup>
  );
}
