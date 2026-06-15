import Image from 'next/image';

type BrandHeaderBgProps = {
  alt?: string;
  gradientClassName?: string;
};

export function BrandHeaderBg({ alt = '', gradientClassName = 'h-16' }: BrandHeaderBgProps) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-sy-bg to-transparent ${gradientClassName}`}
      />
      <div className="pointer-events-none absolute inset-0">
        <Image
          alt={alt}
          className="object-cover object-right"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src="/assets/illustrations/mobile-home/header-banner.webp"
        />
      </div>
    </>
  );
}
