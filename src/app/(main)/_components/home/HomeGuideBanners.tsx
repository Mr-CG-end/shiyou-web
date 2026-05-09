import Image from 'next/image';
import { appCopy } from '@/content/copy';

export function HomeGuideBanners() {
  const copy = appCopy.homePage.guides;
  return (
    <section className="grid grid-cols-[330fr_440fr] gap-1 px-4">
      <button
        className="relative aspect-330/122 overflow-hidden rounded-sy-lg shadow-sy-sm"
        type="button"
      >
        <Image
          alt={copy.feast.imageAlt}
          className="object-cover"
          fill
          sizes="(max-width: 448px) 43vw, 173px"
          src="/assets/illustrations/mobile-home/guide-card.webp"
        />
      </button>
      <button
        className="relative aspect-440/122 overflow-hidden rounded-sy-lg shadow-sy-sm"
        type="button"
      >
        <Image
          alt={copy.share.imageAlt}
          className="object-cover"
          fill
          sizes="(max-width: 448px) 57vw, 231px"
          src="/assets/illustrations/mobile-home/share-card.webp"
        />
      </button>
    </section>
  );
}
