import { Heart } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';

export function AuthBackground() {
  return (
    <header className="relative h-[36dvh] max-h-[340px] min-h-[220px] w-full shrink-0 overflow-hidden">
      <Image
        alt=""
        aria-hidden="true"
        className="object-cover object-top"
        fill
        priority
        sizes="(min-width: 640px) 480px, 100vw"
        src="/assets/images/auth-background.webp"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-b from-transparent to-sy-bg-card"
      />

      <div className="relative flex h-full flex-col">
        <div className="px-6 pt-[max(env(safe-area-inset-top),24px)]">
          <Image
            alt={appCopy.authPage.brandLogoAlt}
            className="h-auto w-44 select-none"
            height={120}
            priority
            src="/assets/brand/shiyou-logo-wordmark.webp"
            width={480}
          />
          <p className="mt-3 text-sm leading-6 text-sy-text-secondary">
            {appCopy.authPage.brandSubtitle}
          </p>

          <div className="mt-5 inline-flex items-center gap-1.5 rounded-sy-full bg-white/70 px-4 py-2 text-xs text-sy-text-secondary shadow-sy-sm backdrop-blur-sm">
            <span>{appCopy.authPage.vibeSlogan}</span>
            <Heart
              aria-hidden="true"
              className="size-3.5 fill-sy-primary text-sy-primary"
              strokeWidth={2}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
