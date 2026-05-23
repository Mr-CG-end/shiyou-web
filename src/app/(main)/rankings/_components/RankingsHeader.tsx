import Image from 'next/image';
import { appCopy } from '@/content/copy';

export function RankingsHeader() {
  return (
    <header className="relative overflow-hidden bg-sy-brand-bg pt-[env(safe-area-inset-top)]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 h-16 bg-linear-to-t from-sy-bg to-transparent"
      />
      <div className="pointer-events-none absolute inset-0">
        <Image
          alt={appCopy.rankingPage.brandHeaderImageAlt}
          className="object-cover object-right"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src="/assets/illustrations/mobile-home/header-banner.webp"
        />
      </div>
      <div className="relative z-20 flex items-center justify-center px-5 pt-5 pb-16">
        <h1 className="text-lg font-bold text-sy-text">{appCopy.rankingPage.title}</h1>
      </div>
    </header>
  );
}
