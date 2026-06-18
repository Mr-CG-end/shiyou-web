import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

const copy = appCopy.rankingPage;

export function RankingsEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center px-6 pt-16 pb-8 text-center">
      <Image
        alt={copy.empty.illustrationAlt}
        className="mb-6 h-auto w-40 select-none"
        height={240}
        src="/assets/illustrations/ranking/empty-illustration.webp"
        width={240}
      />
      <p className="mb-6 text-sm text-sy-text-secondary">{copy.empty.description}</p>
      <Link
        className="rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover"
        href="/publish"
      >
        {copy.empty.action}
      </Link>
    </div>
  );
}

type RankingsErrorStateProps = {
  onRetry: () => void;
};

export function RankingsErrorState({ onRetry }: RankingsErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 pt-16 pb-8 text-center">
      <Image
        alt={copy.error.illustrationAlt}
        className="mb-6 h-auto w-40 select-none"
        height={240}
        src="/assets/illustrations/ranking/error-illustration.webp"
        width={240}
      />
      <h2 className="mb-1 text-base font-bold text-sy-text">{copy.error.title}</h2>
      <p className="mb-6 text-sm text-sy-text-secondary">{copy.error.description}</p>
      <button
        className="rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover"
        onClick={onRetry}
        type="button"
      >
        {copy.error.action}
      </button>
    </div>
  );
}

export function RankingsSchoolRequiredState() {
  return (
    <div className="flex flex-col items-center justify-center px-6 pt-16 pb-8 text-center">
      <Image
        alt={copy.schoolRequired.illustrationAlt}
        className="mb-6 h-auto w-40 select-none"
        height={240}
        src="/assets/illustrations/ranking/empty-illustration.webp"
        width={240}
      />
      <h2 className="mb-1 text-base font-bold text-sy-text">{copy.schoolRequired.title}</h2>
      <p className="mb-6 text-sm text-sy-text-secondary">{copy.schoolRequired.description}</p>
      <Link
        className="rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover"
        href="/"
      >
        {copy.schoolRequired.action}
      </Link>
    </div>
  );
}

export function RankingsLoadingSkeleton() {
  return (
    <output aria-label={copy.loadingAriaLabel} className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((index) => (
        <div
          className="flex items-start gap-2.5 rounded-sy-xl bg-sy-bg-card p-2.5 pr-6 shadow-sy-sm ring-1 ring-sy-border"
          key={index}
        >
          <div className="h-6 w-6 shrink-0 animate-pulse rounded-full bg-sy-border" />
          <div className="h-[72px] w-[72px] shrink-0 animate-pulse rounded-sy-md bg-sy-border" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <div className="h-4 w-3/4 animate-pulse rounded-sy-sm bg-sy-border" />
            <div className="h-3 w-1/2 animate-pulse rounded-sy-sm bg-sy-border" />
            <div className="mt-auto h-3 w-full animate-pulse rounded-sy-sm bg-sy-border" />
          </div>
        </div>
      ))}
    </output>
  );
}
