import Image from 'next/image';
import { appCopy } from '@/content/copy';

export function ProfileBrandHeader() {
  const { header } = appCopy.profilePage;

  return (
    <header className="relative overflow-hidden bg-[#FFF1E5] pt-[env(safe-area-inset-top)] pb-20">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 h-24 bg-linear-to-t from-sy-bg to-transparent"
      />
      <div className="pointer-events-none absolute inset-0">
        <Image
          alt={header.headerImageAlt}
          className="object-cover object-right"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src="/assets/illustrations/mobile-home/header-banner.webp"
        />
      </div>
      <div className="relative z-20 flex flex-col gap-1 px-6 pt-6">
        <h1 className="leading-none">
          <Image
            alt={header.brandLogoAlt}
            className="h-auto w-24 select-none"
            height={90}
            priority
            src="/assets/brand/shiyou-logo-wordmark.webp"
            width={360}
          />
        </h1>
        <p className="mt-1 text-xs font-medium text-sy-text/70">{header.brandSubtitle}</p>
      </div>
    </header>
  );
}
