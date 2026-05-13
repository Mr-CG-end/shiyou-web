import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

type ComingSoonKey = keyof Omit<typeof appCopy.comingSoon, 'backHome'>;

export function ComingSoonScreen(props: { tabKey: ComingSoonKey; descriptionOverride?: string }) {
  const copy = appCopy.comingSoon[props.tabKey];
  const description = props.descriptionOverride ?? copy.description;

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="inline-flex size-16 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
        <Sparkles aria-hidden="true" className="size-7" strokeWidth={2} />
      </span>
      <h1 className="text-lg font-semibold text-sy-text">{copy.title}</h1>
      <p className="max-w-[260px] text-sm leading-6 text-sy-text-secondary">{description}</p>
      <Link
        className="mt-2 inline-flex h-10 items-center rounded-sy-full bg-sy-primary px-6 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
        href="/"
      >
        {appCopy.comingSoon.backHome}
      </Link>
    </section>
  );
}
