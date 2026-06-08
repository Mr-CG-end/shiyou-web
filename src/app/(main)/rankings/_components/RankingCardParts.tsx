import { ChevronRight, Flame, ImageOff } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { appCopy } from '@/content/copy';
import { RankBadge } from './RankBadge';

const copy = appCopy.rankingPage;

function RankingScore({ score }: { score: number }) {
  return (
    <div
      aria-label={copy.finalScoreAriaLabel(score)}
      className="flex shrink-0 items-center gap-0.5 pt-0.5 text-sm font-bold text-sy-primary"
    >
      <Flame aria-hidden="true" className="size-3" strokeWidth={2} />
      <span>{score}</span>
    </div>
  );
}

function RankingChevron() {
  return (
    <ChevronRight
      aria-hidden="true"
      className="absolute top-1/2 right-1 size-4 -translate-y-1/2 text-sy-text-placeholder"
      strokeWidth={2}
    />
  );
}

type RankingCardShellProps = {
  ariaLabel: string;
  children: ReactNode;
  href: string;
  media: ReactNode;
  rank: number;
  score: number;
};

export function RankingCardShell({
  ariaLabel,
  children,
  href,
  media,
  rank,
  score,
}: RankingCardShellProps) {
  return (
    <Link
      aria-label={ariaLabel}
      className="relative flex items-start gap-2.5 rounded-sy-xl bg-sy-bg-card p-2.5 pr-6 shadow-sy-sm ring-1 ring-sy-border transition-colors hover:bg-sy-primary-light/40"
      href={href}
    >
      <RankBadge rank={rank} />
      {media}
      <div className="min-w-0 flex-1">{children}</div>
      <RankingScore score={score} />
      <RankingChevron />
    </Link>
  );
}

type RankingMediaProps = {
  alt: string;
  src: string;
};

export function RankingMedia({ alt, src }: RankingMediaProps) {
  return (
    <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-sy-md bg-sy-border">
      {src ? (
        <Image alt={alt} className="object-cover" fill sizes="72px" src={src} />
      ) : (
        <ImageOff className="size-5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
      )}
    </div>
  );
}
