'use client';

import { Picker } from 'antd-mobile';
import { MapPin } from 'lucide-react';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { appCopy } from '@/content/copy';
import {
  defaultXinxiangUniversityId,
  findXinxiangUniversityNameById,
  xinxiangUniversities,
} from '@/content/mock/xinxiang-universities';

export function HomeBrandHeader() {
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>(
    defaultXinxiangUniversityId,
  );

  const pickerColumns = useMemo(
    () => [
      xinxiangUniversities.map((item) => ({
        label: item.name,
        value: item.id,
      })),
    ],
    [],
  );

  const selectedUniversityName = findXinxiangUniversityNameById(selectedUniversityId);
  const pickerCopy = appCopy.homePage.universityPicker;

  return (
    <header className="relative overflow-hidden bg-[#FFF1E5] pt-[env(safe-area-inset-top)]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 h-16 bg-linear-to-t from-sy-bg to-transparent"
      />
      <div className="pointer-events-none absolute inset-0">
        <Image
          alt={appCopy.homePage.brandHeaderImageAlt}
          className="object-cover object-right"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src="/assets/illustrations/mobile-home/header-banner.webp"
        />
      </div>
      <div className="relative z-20 flex items-start justify-between gap-3 px-5 pt-5 pb-16">
        <div>
          <h1 className="leading-none">
            <Image
              alt={appCopy.homePage.brandLogoAlt}
              className="h-auto w-32 select-none"
              height={120}
              priority
              src="/assets/brand/shiyou-logo-wordmark.webp"
              width={480}
            />
          </h1>
        </div>
        <button
          aria-label={appCopy.homePage.currentUniversityAriaLabel(selectedUniversityName)}
          className="inline-flex items-center gap-1 rounded-sy-full bg-sy-bg-card/70 px-3 py-1 text-sm font-medium text-sy-text shadow-sy-sm backdrop-blur-sm"
          onClick={() => {
            setPickerVisible(true);
          }}
          type="button"
        >
          <MapPin aria-hidden="true" className="size-4 text-sy-primary" strokeWidth={2} />
          <span>{selectedUniversityName}</span>
        </button>
      </div>
      <Picker
        cancelText={pickerCopy.cancelText}
        columns={pickerColumns}
        confirmText={pickerCopy.confirmText}
        onClose={() => {
          setPickerVisible(false);
        }}
        onConfirm={(value) => {
          const [next] = value;
          if (typeof next === 'string') {
            setSelectedUniversityId(next);
          }
        }}
        title={pickerCopy.title}
        value={[selectedUniversityId]}
        visible={pickerVisible}
      />
    </header>
  );
}
