'use client';

import { MapPin } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';
import { useHomeData } from './HomeDataContext';

export function HomeBrandHeader() {
  const { currentSchool, location, openLocationSheet } = useHomeData();
  const locationCopy = appCopy.homePage.location;
  const locationLabel =
    location.status === 'locating'
      ? locationCopy.locating
      : (currentSchool?.schoolName ?? locationCopy.selectSchool);

  return (
    <header className="relative overflow-hidden bg-sy-brand-bg pt-[env(safe-area-inset-top)]">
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
        <div className="flex max-w-[52%] flex-col items-end text-right">
          <button
            aria-label={locationCopy.openSelectorAriaLabel}
            aria-live="polite"
            className="inline-flex max-w-full items-center gap-1 rounded-sy-full bg-sy-bg-card/70 px-3 py-1 text-sm font-medium text-sy-text shadow-sy-sm backdrop-blur-sm transition-colors active:bg-sy-primary-light"
            onClick={openLocationSheet}
            type="button"
          >
            <MapPin aria-hidden="true" className="size-4 text-sy-primary" strokeWidth={2} />
            <span className="truncate">{locationLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
