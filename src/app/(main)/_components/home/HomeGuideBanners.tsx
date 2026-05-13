import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function HomeGuideBanners() {
  const copy = appCopy.homePage.guides;
  return (
    <section className="grid grid-cols-[330fr_440fr] px-4">
      <Link
        aria-label={copy.feast.imageAlt}
        className="relative aspect-330/122 overflow-hidden rounded-sy-lg shadow-sy-sm"
        href="/guides/feast"
      >
        <Image
          alt={copy.feast.imageAlt}
          className="object-cover"
          fill
          sizes="(max-width: 448px) 43vw, 173px"
          src="/assets/illustrations/mobile-home/guide-card.webp"
        />
      </Link>
      <Link
        aria-label={copy.share.imageAlt}
        className="relative aspect-440/122 overflow-hidden rounded-sy-lg shadow-sy-sm"
        href="/publish"
      >
        <Image
          alt={copy.share.imageAlt}
          className="object-cover"
          fill
          sizes="(max-width: 448px) 57vw, 231px"
          src="/assets/illustrations/mobile-home/share-card.webp"
        />
      </Link>
    </section>
  );
}
