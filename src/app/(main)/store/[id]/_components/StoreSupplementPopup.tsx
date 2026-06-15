'use client';

import { Popup, Toast } from 'antd-mobile';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';
import { supplementStoreInfo } from '@/libs/api/store-detail';
import type { StoreSupplementPayload } from '@/libs/api/store-detail';

const copy = appCopy.storeDetailPage.supplementForm;

type StoreSupplementPopupProps = {
  detail: StoreDetailData;
  onClose: () => void;
  onSubmitted: () => void;
  storeId: string;
  visible: boolean;
};

function ErrorText({ message }: { message: string | undefined }) {
  return message ? <span className="text-[11px] text-sy-error">{message}</span> : null;
}

function isCampusInternalShopType(value: number | ''): boolean {
  return value === 1 || value === 2;
}

export function StoreSupplementPopup({
  detail,
  onClose,
  onSubmitted,
  storeId,
  visible,
}: StoreSupplementPopupProps) {
  const [address, setAddress] = useState('');
  const [longitude, setLongitude] = useState('113.91245');
  const [latitude, setLatitude] = useState('35.33231');
  const [locationNote, setLocationNote] = useState('');
  const [internalShopType, setInternalShopType] = useState<number | ''>('');
  const [schoolName, setSchoolName] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const shouldShowSchoolName = detail.shopScope === 1 || isCampusInternalShopType(internalShopType);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setAddress(detail.address || '');
    setLongitude('113.91245');
    setLatitude('35.33231');
    setLocationNote(detail.locationDescription || '');
    setInternalShopType(detail.internalShopType ?? '');
    setSchoolName('');
    setCategories(detail.category ? detail.category.split(' · ').filter(Boolean) : []);
    setErrors({});
  }, [detail, visible]);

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
      onSubmitted();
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

  return (
    <Popup
      bodyStyle={{
        background: 'transparent',
      }}
      closeOnMaskClick
      onMaskClick={onClose}
      position="bottom"
      visible={visible}
    >
      <section className="relative mx-auto flex max-h-[85vh] w-full max-w-md flex-col overflow-y-auto rounded-t-sy-xl bg-sy-bg-card px-5 pt-6 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <button
          aria-label={copy.closeLabel}
          className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-sy-full text-sy-text-placeholder transition-colors active:bg-sy-primary-light"
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </button>

        <h2 className="mb-4 text-center text-[17px] font-bold text-sy-text">{copy.title}</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

          <div>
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
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-sy-text-secondary">
              {copy.locationNoteLabel}
            </span>
            <textarea
              className="min-h-16 w-full resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] leading-6 text-sy-text outline-none focus:border-sy-primary"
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
            <div className="flex flex-col gap-1.5">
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

          <div className="flex flex-col gap-1.5">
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

          <button
            className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center rounded-sy-full bg-sy-primary text-[15px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? copy.submitting : copy.submitAction}
          </button>
        </form>
      </section>
    </Popup>
  );
}
