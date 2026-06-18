import Image from 'next/image';
import { appCopy } from '@/content/copy';
import { BrandHeaderBg } from '../../_components/BrandHeaderBg';

export function ProfileBrandHeader() {
  const { header } = appCopy.profilePage;

  return (
    <header className="relative overflow-hidden bg-sy-brand-bg pt-[env(safe-area-inset-top)] pb-20">
      <BrandHeaderBg alt={header.headerImageAlt} gradientClassName="h-24" />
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
      </div>
    </header>
  );
}
