'use client';

import { Toast } from 'antd-mobile';
import { CheckCircle2, Clock3 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';
import { supplementStoreInfo } from '@/libs/api/store-detail';
import type { StoreSupplementPayload } from '@/libs/api/store-detail';

const copy = appCopy.storeDetailPage.supplementForm;

export type StoreSupplementPageStatus =
  | 'form'
  | 'auditing'
  | 'notRequired'
  | 'unavailable'
  | 'error';

type StoreSupplementClientProps = {
  detail?: StoreDetailData;
  status: StoreSupplementPageStatus;
  storeId: string;
};

function ErrorText({ message }: { message: string | undefined }) {
  return message ? <span className="text-[11px] text-sy-error">{message}</span> : null;
}

function isCampusInternalShopType(value: number | ''): boolean {
  return value === 1 || value === 2;
}

function StatusPanel(props: {
  actionLabel: string;
  description: string;
  icon: 'success' | 'pending';
  onAction: () => void;
  title: string;
}) {
  const Icon = props.icon === 'success' ? CheckCircle2 : Clock3;

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-5 inline-flex size-14 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
        <Icon aria-hidden="true" className="size-7" strokeWidth={1.9} />
      </div>
      <h2 className="text-[19px] font-bold text-sy-text">{props.title}</h2>
      <p className="mt-2 max-w-[280px] text-[14px] leading-6 text-sy-text-secondary">
        {props.description}
      </p>
      <button
        className="mt-8 rounded-sy-full bg-sy-primary px-8 py-2.5 text-[14px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
        onClick={props.onAction}
        type="button"
      >
        {props.actionLabel}
      </button>
    </section>
  );
}

export function StoreSupplementClient({ detail, status, storeId }: StoreSupplementClientProps) {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [address, setAddress] = useState(detail?.address ?? '');
  const [longitude, setLongitude] = useState('113.91245');
  const [latitude, setLatitude] = useState('35.33231');
  const [locationNote, setLocationNote] = useState(detail?.locationDescription ?? '');
  const [internalShopType, setInternalShopType] = useState<number | ''>(
    detail?.internalShopType ?? '',
  );
  const [schoolName, setSchoolName] = useState('');
  const [categories, setCategories] = useState<string[]>(
    detail?.category ? detail.category.split(' · ').filter(Boolean) : [],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const shouldShowSchoolName =
    detail?.shopScope === 1 || isCampusInternalShopType(internalShopType);

  const goStoreDetail = () => {
    router.replace(`/store/${storeId}`);
  };

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const toggleCategory = (category: string) => {
    setCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
    clearError('categories');
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!address.trim()) {
      nextErrors.address = copy.addressRequired;
    }
    const parsedLong = Number.parseFloat(longitude);
    const parsedLat = Number.parseFloat(latitude);
    if (Number.isNaN(parsedLong) || Number.isNaN(parsedLat)) {
      nextErrors.coords = copy.numberRequired;
    }
    if (!locationNote.trim()) {
      nextErrors.locationNote = copy.locationNoteRequired;
    }
    if (internalShopType === '') {
      nextErrors.internalShopType = copy.internalShopTypeRequired;
    }
    if (shouldShowSchoolName && !schoolName.trim()) {
      nextErrors.schoolName = copy.schoolNameRequired;
    }
    if (categories.length === 0) {
      nextErrors.categories = copy.categoriesRequired;
    }
    return nextErrors;
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const toast = Toast.show({
      icon: 'loading',
      content: copy.submitting,
      duration: 0,
    });

    try {
      const payload: StoreSupplementPayload = {
        address: address.trim(),
        longitude: Number.parseFloat(longitude),
        latitude: Number.parseFloat(latitude),
        locationNote: locationNote.trim(),
        internalShopType: Number(internalShopType),
        categories,
      };
      if (shouldShowSchoolName) {
        payload.schoolName = schoolName.trim();
      }

      const result = await supplementStoreInfo(storeId, payload);
      toast.close();

      if (!result.ok) {
        Toast.show({
          icon: 'fail',
          content: result.error?.message || copy.submitFailed,
        });
        return;
      }

      Toast.show({
        icon: 'success',
        content: copy.submitSuccess,
      });
      setSubmitted(true);
    } catch {
      toast.close();
      Toast.show({
        icon: 'fail',
        content: copy.submitFailed,
      });
    } finally {
      setSubmitting(false);
    }
  };

  let content;

  if (submitted) {
    content = (
      <StatusPanel
        actionLabel={copy.backToStoreAction}
        description={copy.submitSuccessDescription}
        icon="success"
        onAction={goStoreDetail}
        title={copy.submitSuccessTitle}
      />
    );
  } else if (status === 'auditing') {
    content = (
      <StatusPanel
        actionLabel={copy.backToStoreAction}
        description={copy.auditingDescription}
        icon="pending"
        onAction={goStoreDetail}
        title={copy.auditingTitle}
      />
    );
  } else if (status === 'notRequired') {
    content = (
      <StatusPanel
        actionLabel={copy.backToStoreAction}
        description={copy.notRequiredDescription}
        icon="success"
        onAction={goStoreDetail}
        title={copy.notRequiredTitle}
      />
    );
  } else if (status === 'error') {
    content = (
      <StatusPanel
        actionLabel={copy.retryAction}
        description={copy.errorDescription}
        icon="pending"
        onAction={() => {
          router.refresh();
        }}
        title={copy.errorTitle}
      />
    );
  } else if (status === 'unavailable' || !detail) {
    content = (
      <StatusPanel
        actionLabel={copy.backAction}
        description={copy.unavailableDescription}
        icon="pending"
        onAction={() => {
          router.back();
        }}
        title={copy.unavailableTitle}
      />
    );
  } else {
    content = (
      <div className="px-4 py-4">
        <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
          <h1 className="text-[19px] font-bold text-sy-text">{copy.title}</h1>
          <p className="mt-2 text-[13px] leading-6 text-sy-text-secondary">
            {copy.pageDescription}
          </p>
        </section>

        <form className="mt-3 flex flex-col gap-3" onSubmit={handleSubmit}>
          <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-sy-text-secondary">
                {copy.addressLabel}
              </span>
              <input
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                onChange={(e) => {
                  setAddress(e.target.value);
                  clearError('address');
                }}
                placeholder={copy.addressPlaceholder}
                type="text"
                value={address}
              />
              <ErrorText message={errors.address} />
            </div>
          </section>

          <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
            <span className="mb-1.5 block text-[12px] font-medium text-sy-text-secondary">
              {copy.longitudeLabel} / {copy.latitudeLabel}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <input
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                onChange={(e) => {
                  setLongitude(e.target.value);
                  clearError('coords');
                }}
                placeholder={copy.longitudeLabel}
                type="text"
                value={longitude}
              />
              <input
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                onChange={(e) => {
                  setLatitude(e.target.value);
                  clearError('coords');
                }}
                placeholder={copy.latitudeLabel}
                type="text"
                value={latitude}
              />
            </div>
            {errors.coords ? (
              <span className="mt-1 block text-[11px] text-sy-error">{errors.coords}</span>
            ) : null}
          </section>

          <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-sy-text-secondary">
                {copy.locationNoteLabel}
              </span>
              <textarea
                className="min-h-20 w-full resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] leading-6 text-sy-text outline-none focus:border-sy-primary"
                maxLength={80}
                onChange={(e) => {
                  setLocationNote(e.target.value);
                  clearError('locationNote');
                }}
                placeholder={copy.locationNotePlaceholder}
                value={locationNote}
              />
              <ErrorText message={errors.locationNote} />
            </div>
          </section>

          <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-sy-text-secondary">
                {copy.internalShopTypeLabel}
              </span>
              <select
                className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary disabled:opacity-60"
                onChange={(e) => {
                  setInternalShopType(e.target.value === '' ? '' : Number(e.target.value));
                  clearError('internalShopType');
                }}
                value={internalShopType}
              >
                <option value="">{copy.internalShopTypePlaceholder}</option>
                {copy.internalShopTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ErrorText message={errors.internalShopType} />
            </div>

            {shouldShowSchoolName ? (
              <div className="mt-3 flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-sy-text-secondary">
                  {copy.schoolNameLabel}
                </span>
                <input
                  className="h-10 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary"
                  onChange={(e) => {
                    setSchoolName(e.target.value);
                    clearError('schoolName');
                  }}
                  placeholder={copy.schoolNamePlaceholder}
                  type="text"
                  value={schoolName}
                />
                <ErrorText message={errors.schoolName} />
              </div>
            ) : null}
          </section>

          <section className="rounded-sy-lg bg-sy-bg-card px-4 py-4 shadow-sy-sm">
            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-medium text-sy-text-secondary">
                {copy.categoriesLabel}
              </span>
              <ul className="flex flex-wrap gap-2">
                {copy.categoriesOptions.map((category) => {
                  const active = categories.includes(category);
                  return (
                    <li key={category}>
                      <button
                        aria-pressed={active}
                        className={
                          active
                            ? 'cursor-pointer rounded-sy-full bg-sy-primary px-3 py-1 text-[12px] font-medium text-sy-primary-foreground transition-colors'
                            : 'cursor-pointer rounded-sy-full bg-sy-bg px-3 py-1 text-[12px] text-sy-text-secondary ring-1 ring-sy-border transition-colors'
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
              <ErrorText message={errors.categories} />
            </div>
          </section>

          <div className="sticky bottom-0 -mx-4 mt-1 bg-sy-bg/95 px-4 pt-2 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-md">
            <button
              className="flex h-12 w-full cursor-pointer items-center justify-center rounded-sy-full bg-sy-primary text-[15px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover disabled:opacity-60"
              disabled={submitting}
              type="submit"
            >
              {submitting ? copy.submitting : copy.submitAction}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg">
      <MobilePageHeader backLabel={copy.backLabel} title={copy.navTitle} />
      {content}
    </div>
  );
}
