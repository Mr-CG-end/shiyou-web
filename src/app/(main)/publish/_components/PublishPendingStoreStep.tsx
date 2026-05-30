'use client';

import { useId, useMemo, useState } from 'react';
import { appCopy } from '@/content/copy';
import { formatPublishLocationSummary } from '../publish-location-state';
import type { PublishPendingStoreDraft } from '../publish-location-state';
import {
  PUBLISH_PENDING_STORE_NAME_MAX,
  PUBLISH_PENDING_STORE_NAME_MIN,
} from '../publish-review-state';
import { PublishStepHeader } from './PublishStepHeader';

const copy = appCopy.publishReviewPage;
const pendingCopy = copy.pendingStore;

type Errors = Partial<Record<keyof PublishPendingStoreDraft, string>>;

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
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] text-sy-text-secondary">{label}</span>
      {children}
      {error ? <span className="text-[11px] text-sy-error">{error}</span> : null}
    </label>
  );
}

export function PublishPendingStoreStep({
  draft,
  onChange,
  onBack,
  onOpenLocationPicker,
  onSubmit,
}: PublishPendingStoreStepProps) {
  const [errors, setErrors] = useState<Errors>({});
  const titleId = useId();

  const update = <K extends keyof PublishPendingStoreDraft>(
    key: K,
    value: PublishPendingStoreDraft[K],
  ) => {
    onChange({ ...draft, [key]: value });
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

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
    if (draft.category.trim().length === 0) {
      next.category = pendingCopy.validation.categoryRequired;
    }
    if (draft.scope === 'in') {
      if (!draft.university || draft.university.trim().length === 0) {
        next.university = pendingCopy.validation.universityRequired;
      }
      if (!draft.campusType || draft.campusType.trim().length === 0) {
        next.campusType = pendingCopy.validation.campusTypeRequired;
      }
    }
    return next;
  };

  const handleSubmit = () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(draft);
    }
  };

  const universityOptions = useMemo(() => copy.universityOptions, []);
  const hasSelectedLocation =
    draft.latitude !== undefined &&
    draft.longitude !== undefined &&
    draft.address.trim().length > 0;
  const locationSummary = hasSelectedLocation ? formatPublishLocationSummary(draft) : null;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-24">
      <PublishStepHeader onBack={onBack} title={copy.navTitle} />

      <section className="px-4 py-4" aria-labelledby={titleId}>
        <h1 className="text-[17px] font-bold text-sy-text" id={titleId}>
          {pendingCopy.title}
        </h1>
      </section>

      <section className="mx-4 flex flex-col gap-4 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
        <FieldGroup label={pendingCopy.scopeLabel}>
          <div className="flex gap-2">
            {[
              { value: 'in' as const, label: pendingCopy.scopeIn },
              { value: 'out' as const, label: pendingCopy.scopeOut },
            ].map((option) => {
              const active = draft.scope === option.value;
              return (
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'h-10 flex-1 rounded-sy-full bg-sy-primary text-[13px] font-medium text-sy-primary-foreground shadow-sy-sm'
                      : 'h-10 flex-1 rounded-sy-full bg-sy-bg text-[13px] text-sy-text-secondary ring-1 ring-sy-border'
                  }
                  key={option.value}
                  onClick={() => {
                    update('scope', option.value);
                    if (option.value === 'out') {
                      // 切到校外时清空学校/校内类型，避免再返回时残留校内字段。
                      onChange({
                        ...draft,
                        scope: 'out',
                        university: undefined,
                        campusType: undefined,
                      });
                    }
                  }}
                  type="button"
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </FieldGroup>

        {draft.scope === 'in' ? (
          <>
            <FieldGroup error={errors.university} label={pendingCopy.universityLabel}>
              <select
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                onChange={(event) => {
                  update('university', event.target.value);
                }}
                value={draft.university ?? ''}
              >
                <option value="">{pendingCopy.universityPlaceholder}</option>
                {universityOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </FieldGroup>

            <FieldGroup error={errors.campusType} label={pendingCopy.campusTypeLabel}>
              <select
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                onChange={(event) => {
                  update('campusType', event.target.value);
                }}
                value={draft.campusType ?? ''}
              >
                <option value="">{pendingCopy.campusTypePlaceholder}</option>
                {pendingCopy.campusTypeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </FieldGroup>
          </>
        ) : null}

        <FieldGroup error={errors.name} label={pendingCopy.nameLabel}>
          <input
            className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
            maxLength={PUBLISH_PENDING_STORE_NAME_MAX}
            onChange={(event) => {
              update('name', event.target.value);
            }}
            placeholder={pendingCopy.namePlaceholder}
            type="text"
            value={draft.name}
          />
        </FieldGroup>

        <FieldGroup error={errors.category} label={pendingCopy.categoryLabel}>
          <input
            className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
            maxLength={30}
            onChange={(event) => {
              update('category', event.target.value);
            }}
            placeholder={pendingCopy.categoryPlaceholder}
            type="text"
            value={draft.category}
          />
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
        </section>

        <FieldGroup label={pendingCopy.locationLabel}>
          <textarea
            className="min-h-16 w-full resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] leading-6 text-sy-text outline-none focus:border-sy-primary"
            maxLength={80}
            onChange={(event) => {
              update('locationDescription', event.target.value);
            }}
            placeholder={pendingCopy.locationPlaceholder}
            value={draft.locationDescription}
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
