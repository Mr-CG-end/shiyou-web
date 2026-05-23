import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function ProfileAboutContent() {
  const aboutCopy = appCopy.profilePage.aboutPage;

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col items-center gap-3 rounded-sy-lg bg-sy-bg-card px-4 py-8 text-center shadow-sy-sm">
        <Image
          alt={aboutCopy.appName}
          className="h-auto w-32 select-none"
          height={120}
          priority
          src="/assets/brand/shiyou-logo-wordmark.webp"
          width={480}
        />
        <h2 className="text-base font-semibold text-sy-text">{aboutCopy.appName}</h2>
        <p className="text-sm text-sy-text-secondary">{aboutCopy.slogan}</p>
        <p className="text-xs text-sy-text-placeholder">
          {aboutCopy.versionTemplate(aboutCopy.version)}
        </p>
        <p className="mt-2 max-w-[300px] text-[13px] leading-6 text-sy-text">
          {aboutCopy.description}
        </p>
      </div>

      <div className="rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <h3 className="px-4 pt-4 pb-2 text-sm font-semibold text-sy-text">
          {aboutCopy.sectionLegal}
        </h3>
        <ul className="divide-y divide-sy-bg/80">
          <li>
            <Link
              className="flex items-center justify-between px-4 py-3.5 text-sm text-sy-text active:opacity-70"
              href="/legal/user-agreement"
            >
              <span>{aboutCopy.userAgreementLabel}</span>
              <ChevronRight aria-hidden="true" className="size-4 text-sy-text/30" />
            </Link>
          </li>
          <li>
            <Link
              className="flex items-center justify-between px-4 py-3.5 text-sm text-sy-text active:opacity-70"
              href="/legal/privacy-policy"
            >
              <span>{aboutCopy.privacyPolicyLabel}</span>
              <ChevronRight aria-hidden="true" className="size-4 text-sy-text/30" />
            </Link>
          </li>
        </ul>
      </div>

      <p className="mt-auto pt-4 text-center text-[11px] text-sy-text-placeholder">
        {aboutCopy.copyright}
      </p>
    </section>
  );
}
