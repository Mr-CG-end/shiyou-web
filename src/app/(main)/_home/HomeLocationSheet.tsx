'use client';

import { Popup } from 'antd-mobile';
import { LocateFixed, MapPin, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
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
        className="mx-auto flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-t-sy-xl bg-sy-bg-card pt-5 pb-[calc(18px+env(safe-area-inset-bottom))] shadow-sy-lg"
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

        <div className="mt-5 flex-1 overflow-y-auto px-5">
          <h3 className="mb-3 text-[13px] font-semibold text-sy-text">{copy.manualSectionTitle}</h3>
          {schools.status === 'loading' || schools.status === 'idle' ? (
            <div className="rounded-sy-lg bg-sy-bg p-4 text-center text-[13px] text-sy-text-secondary">
              {copy.schoolListLoading}
            </div>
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
          {schools.status === 'success' ? (
            <ul className="space-y-2">
              {schools.schools.map((school) => (
                <li key={school.id}>
                  <button
                    className="flex w-full items-center gap-3 rounded-sy-lg bg-sy-bg p-3 text-left ring-1 ring-sy-border transition-colors active:bg-sy-primary-light disabled:opacity-70"
                    disabled={isApplyingSchool}
                    onClick={() => {
                      void handleManualSelect(school);
                    }}
                    type="button"
                  >
                    <MapPin
                      aria-hidden="true"
                      className="size-4 shrink-0 text-sy-primary"
                      strokeWidth={1.8}
                    />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-sy-text">
                      {school.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </Popup>
  );
}
