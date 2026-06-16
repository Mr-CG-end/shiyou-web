'use client';

import { Picker } from 'antd-mobile';
import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getSchools } from '@/libs/api/publish-review';
import type { PublishNamedOption } from '@/libs/api/publish-review';
import {
  formatPublishLocationSummary,
  isPendingStoreLocationNoteReady,
} from '../publish-location-state';
import type { PublishPendingStoreDraft } from '../publish-location-state';
import {
  PUBLISH_PENDING_STORE_NAME_MAX,
  PUBLISH_PENDING_STORE_NAME_MIN,
  storeKindToScope,
} from '../publish-review-state';
import type { PublishStoreKind } from '../publish-review-state';
import { PublishStepHeader } from './PublishStepHeader';

const copy = appCopy.publishReviewPage;
const pendingCopy = copy.pendingStore;

function noopCleanup(): void {
  /* no-op cleanup used when school options are inactive */
}

type ErrorKey = 'name' | 'storeKind' | 'categories' | 'schoolName' | 'location' | 'locationNote';
type Errors = Partial<Record<ErrorKey, string>>;

type SchoolsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; schools: PublishNamedOption[] }
  | { status: 'error' };

type PublishPendingStoreStepProps = {
  draft: PublishPendingStoreDraft;
  onChange: (draft: PublishPendingStoreDraft) => void;
  onBack: () => void;
  onSubmit: (draft: PublishPendingStoreDraft) => void;
  onOpenLocationPicker: (draft: PublishPendingStoreDraft) => void;
  /** 限流场景由父组件控制；这里只做表单校验。 */
};

function FieldGroup({
  label,
  error,
  asLabel = true,
  children,
}: {
  label: string;
  error?: string;
  asLabel?: boolean;
  children: React.ReactNode;
}) {
  const content = (
    <>
      <span className="text-[12px] text-sy-text-secondary">{label}</span>
      {children}
      {error ? <span className="text-[11px] text-sy-error">{error}</span> : null}
    </>
  );

  if (!asLabel) {
    return <div className="flex flex-col gap-1.5">{content}</div>;
  }

  return <label className="flex flex-col gap-1.5">{content}</label>;
}

export function PublishPendingStoreStep({
  draft,
  onChange,
  onBack,
  onOpenLocationPicker,
  onSubmit,
}: PublishPendingStoreStepProps) {
  const [errors, setErrors] = useState<Errors>({});
  const [schools, setSchools] = useState<SchoolsState>({ status: 'idle' });
  const [schoolsRetryToken, setSchoolsRetryToken] = useState(0);
  const [pickerVisible, setPickerVisible] = useState(false);
  const titleId = useId();

  const isCampus = draft.storeKind !== undefined && storeKindToScope(draft.storeKind) === 'in';

  useEffect(() => {
    if (!isCampus) {
      return noopCleanup;
    }
    let active = true;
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
  }, [isCampus, schoolsRetryToken]);

  const clearError = (key: ErrorKey) => {
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleStoreKindChange = (storeKind: PublishStoreKind) => {
    if (storeKindToScope(storeKind) === 'out') {
      // 切到校外时清空学校字段，避免再切回校内时残留。
      onChange({ ...draft, storeKind, schoolName: undefined, schoolId: undefined });
    } else {
      onChange({ ...draft, storeKind });
    }
    clearError('storeKind');
  };

  // 严格按 schoolId 选择：选项 value 为学校 id，只能从 /api/v1/web/schools 返回的列表里选。
  const handleSchoolChange = (idValue: string) => {
    const matched =
      schools.status === 'success'
        ? schools.schools.find((item) => String(item.id) === idValue)
        : undefined;
    onChange({
      ...draft,
      schoolId: matched?.id,
      schoolName: matched?.name,
    });
    clearError('schoolName');
  };

  const toggleCategory = (category: string) => {
    const next = draft.categories.includes(category)
      ? draft.categories.filter((item) => item !== category)
      : [...draft.categories, category];
    onChange({ ...draft, categories: next });
    clearError('categories');
  };

  const hasSelectedLocation =
    draft.latitude !== undefined &&
    draft.longitude !== undefined &&
    draft.address.trim().length > 0;
  const locationSummary = hasSelectedLocation ? formatPublishLocationSummary(draft) : null;

  const validate = (): Errors => {
    const next: Errors = {};
    const trimmedName = draft.name.trim();
    if (trimmedName.length === 0) {
      next.name = pendingCopy.validation.nameRequired;
    } else if (
      trimmedName.length < PUBLISH_PENDING_STORE_NAME_MIN ||
      trimmedName.length > PUBLISH_PENDING_STORE_NAME_MAX
    ) {
      next.name = pendingCopy.validation.nameLength;
    }
    if (draft.storeKind === undefined) {
      next.storeKind = pendingCopy.validation.storeKindRequired;
    }
    if (draft.categories.length === 0) {
      next.categories = pendingCopy.validation.categoryRequired;
    }
    if (isCampus && draft.schoolId === undefined) {
      next.schoolName = pendingCopy.validation.universityRequired;
    }
    if (!hasSelectedLocation) {
      next.location = pendingCopy.validation.locationRequired;
    }
    if (!isPendingStoreLocationNoteReady(draft.locationNote)) {
      next.locationNote = pendingCopy.validation.locationNoteRequired;
    }
    return next;
  };

  const handleSubmit = () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onSubmit({ ...draft, locationNote: draft.locationNote.trim() });
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-24">
      <PublishStepHeader onBack={onBack} title={copy.navTitle} />

      <section aria-labelledby={titleId} className="px-4 py-4">
        <h1 className="text-[17px] font-bold text-sy-text" id={titleId}>
          {pendingCopy.title}
        </h1>
      </section>

      <section className="mx-4 flex flex-col gap-4 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ring-1 ring-sy-border/40">
        <FieldGroup asLabel={false} error={errors.storeKind} label={pendingCopy.storeKindLabel}>
          <div className="hide-scrollbar -mx-1 overflow-x-auto px-1">
            <div className="flex w-max gap-3 pt-1 pb-1">
              {pendingCopy.storeKindOptions.map((option) => {
                const active = draft.storeKind === option.value;
                return (
                  <button
                    aria-pressed={active}
                    className={
                      active
                        ? 'flex h-10 items-center justify-center rounded-sy-md bg-sy-primary-light/40 px-5 text-[14px] font-medium text-sy-primary ring-1 ring-sy-primary transition-all active:scale-95'
                        : 'flex h-10 items-center justify-center rounded-sy-md bg-sy-bg px-5 text-[14px] text-sy-text-secondary ring-1 ring-sy-border transition-all active:bg-sy-primary-light/20'
                    }
                    key={option.value}
                    onClick={() => {
                      handleStoreKindChange(option.value);
                    }}
                    type="button"
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </FieldGroup>

        {isCampus ? (
          <FieldGroup error={errors.schoolName} label={pendingCopy.universityLabel}>
            {schools.status === 'error' ? (
              <button
                className="flex h-11 w-full items-center rounded-sy-md border border-sy-error/50 bg-sy-error/5 px-3.5 text-left text-[15px] text-sy-error transition-colors outline-none active:bg-sy-error/10"
                onClick={() => {
                  setSchoolsRetryToken((token) => token + 1);
                }}
                type="button"
              >
                {pendingCopy.universityErrorHint}
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (schools.status === 'success') {
                      setPickerVisible(true);
                    }
                  }}
                  disabled={schools.status !== 'success'}
                  className="flex h-11 w-full items-center justify-between rounded-sy-md border border-sy-border bg-sy-bg-card px-3.5 text-[15px] text-sy-text transition-all outline-none focus-within:border-sy-primary focus-within:ring-2 focus-within:ring-sy-primary/20 active:bg-sy-primary-light/10 disabled:opacity-60"
                >
                  <span className={draft.schoolName ? 'text-sy-text' : 'text-sy-text-placeholder'}>
                    {draft.schoolName ??
                      (schools.status === 'success'
                        ? pendingCopy.universityPlaceholder
                        : pendingCopy.universityLoadingPlaceholder)}
                  </span>
                  <ChevronDown className="h-4 w-4 text-sy-text-secondary opacity-60" />
                </button>
                <Picker
                  columns={[
                    schools.status === 'success'
                      ? schools.schools.map((school) => ({
                          label: school.name,
                          value: String(school.id),
                        }))
                      : [],
                  ]}
                  visible={pickerVisible}
                  onClose={() => {
                    setPickerVisible(false);
                  }}
                  value={draft.schoolId === undefined ? [] : [String(draft.schoolId)]}
                  onConfirm={(val) => {
                    const [selectedVal] = val;
                    if (selectedVal !== null && selectedVal !== undefined) {
                      handleSchoolChange(String(selectedVal));
                    }
                    setPickerVisible(false);
                  }}
                  title={pendingCopy.universityPlaceholder}
                  cancelText={pendingCopy.cancelAction}
                  confirmText={pendingCopy.confirmAction}
                />
              </div>
            )}
          </FieldGroup>
        ) : null}

        <FieldGroup error={errors.name} label={pendingCopy.nameLabel}>
          <input
            className="h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3.5 text-[15px] text-sy-text transition-shadow outline-none focus:border-sy-primary focus:ring-2 focus:ring-sy-primary/20"
            maxLength={PUBLISH_PENDING_STORE_NAME_MAX}
            onChange={(event) => {
              onChange({ ...draft, name: event.target.value });
              clearError('name');
            }}
            placeholder={pendingCopy.namePlaceholder}
            type="text"
            value={draft.name}
          />
        </FieldGroup>

        <FieldGroup asLabel={false} error={errors.categories} label={pendingCopy.categoryLabel}>
          <span className="text-[11px] text-sy-text-placeholder">{pendingCopy.categoryHint}</span>
          <ul className="flex flex-wrap gap-2">
            {pendingCopy.categoryOptions.map((category) => {
              const active = draft.categories.includes(category);
              return (
                <li key={category}>
                  <button
                    aria-pressed={active}
                    className={
                      active
                        ? 'rounded-sy-full bg-sy-primary px-3.5 py-1.5 text-[13px] font-medium text-sy-primary-foreground shadow-sy-sm transition-transform active:scale-95'
                        : 'rounded-sy-full bg-sy-bg px-3.5 py-1.5 text-[13px] text-sy-text-secondary ring-1 ring-sy-border transition-colors active:bg-sy-primary-light/20'
                    }
                    onClick={() => {
                      toggleCategory(category);
                    }}
                    type="button"
                  >
                    {category}
                  </button>
                </li>
              );
            })}
          </ul>
        </FieldGroup>

        <section aria-label={pendingCopy.locationCardLabel}>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[12px] text-sy-text-secondary">
              {pendingCopy.locationCardLabel}
            </span>
            {hasSelectedLocation ? (
              <span className="rounded-sy-full bg-sy-primary-light px-2 py-0.5 text-[11px] text-sy-primary">
                {pendingCopy.locationCardSelectedLabel}
              </span>
            ) : null}
          </div>
          <button
            aria-label={pendingCopy.locationCardAriaLabel}
            className="flex w-full items-center justify-between gap-3 rounded-sy-lg bg-sy-bg p-3 text-left ring-1 ring-sy-border transition-colors active:bg-sy-primary-light/60"
            onClick={() => {
              onOpenLocationPicker(draft);
            }}
            type="button"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-sy-text">
                {locationSummary?.title ?? pendingCopy.locationCardPlaceholderTitle}
              </span>
              <span className="mt-1 line-clamp-2 text-[12px] leading-5 text-sy-text-secondary">
                {locationSummary?.description ?? pendingCopy.locationCardPlaceholderDescription}
              </span>
            </span>
            <span className="shrink-0 rounded-sy-full bg-sy-bg-card px-3 py-1 text-[12px] font-medium text-sy-primary ring-1 ring-sy-primary/20">
              {hasSelectedLocation
                ? pendingCopy.locationCardChangeAction
                : pendingCopy.locationCardAction}
            </span>
          </button>
          {errors.location ? (
            <span className="mt-1 block text-[11px] text-sy-error">{errors.location}</span>
          ) : null}
        </section>

        <FieldGroup error={errors.locationNote} label={pendingCopy.locationLabel}>
          <textarea
            className="min-h-20 w-full resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3.5 py-3 text-[15px] leading-relaxed text-sy-text transition-shadow outline-none focus:border-sy-primary focus:ring-2 focus:ring-sy-primary/20"
            maxLength={80}
            onChange={(event) => {
              onChange({ ...draft, locationNote: event.target.value });
              clearError('locationNote');
            }}
            placeholder={pendingCopy.locationPlaceholder}
            value={draft.locationNote}
          />
        </FieldGroup>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-sy-border bg-sy-bg-card/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur">
        <button
          className="h-12 w-full rounded-sy-full bg-sy-primary text-[15px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
          onClick={handleSubmit}
          type="button"
        >
          {pendingCopy.nextAction}
        </button>
      </div>
    </div>
  );
}
