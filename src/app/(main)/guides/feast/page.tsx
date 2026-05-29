import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  MapPinned,
  PencilLine,
  Search,
  Utensils,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import { HideBottomNavOnGuideFeast } from './HideBottomNavOnGuideFeast';

const quickGuideIcons: LucideIcon[] = [MapPinned, BadgeCheck, Clock];
const sceneIcons: LucideIcon[] = [Search, Utensils, Clock];

function IconCard(props: { description: string; icon: LucideIcon; title: string }) {
  const Icon = props.icon;

  return (
    <article className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
      <span className="inline-flex size-8 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
        <Icon aria-hidden="true" className="size-4" strokeWidth={2.2} />
      </span>
      <h3 className="mt-2 text-sm font-semibold text-sy-text">{props.title}</h3>
      <p className="mt-1 text-xs leading-5 text-sy-text-secondary">{props.description}</p>
    </article>
  );
}

export default function GuideFeastPage() {
  const copy = appCopy.guideFeastPage;

  return (
    <main className="flex min-h-dvh flex-col bg-sy-bg pb-[env(safe-area-inset-bottom)] text-sy-text">
      <HideBottomNavOnGuideFeast />

      <div className="pointer-events-none sticky top-3 z-30 h-0 self-stretch">
        <Link
          aria-label={copy.backAriaLabel}
          className="pointer-events-auto ml-3 inline-flex size-11 items-center justify-center rounded-sy-full bg-sy-bg-card/85 text-sy-text shadow-sy-sm ring-1 ring-sy-text/10 backdrop-blur transition-colors hover:bg-sy-bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sy-primary active:bg-sy-bg-card"
          href="/"
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.2} />
        </Link>
      </div>

      <section className="px-4 pb-5">
        <div className="relative aspect-330/122 overflow-hidden rounded-sy-lg shadow-sy-sm">
          <Image
            alt={copy.heroImageAlt}
            className="object-cover"
            fill
            priority
            sizes="(max-width: 448px) 100vw, 448px"
            src="/assets/illustrations/mobile-home/guide-card.webp"
          />
        </div>
        <p className="mt-5 text-xs font-medium text-sy-primary">{copy.kicker}</p>
        <h1 className="mt-2 text-2xl leading-8 font-semibold text-sy-text">{copy.heroTitle}</h1>
        <p className="mt-3 text-sm leading-6 text-sy-text-secondary">{copy.heroDescription}</p>
        <div className="mt-4 flex gap-2">
          <Link
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-sy-full bg-sy-primary px-4 text-sm font-medium text-sy-primary-foreground shadow-sy-sm"
            href="/search"
          >
            <Search aria-hidden="true" className="size-4" strokeWidth={2.2} />
            {copy.searchAction}
          </Link>
          <Link
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-sy-full bg-sy-bg-card px-4 text-sm font-medium text-sy-text shadow-sy-sm"
            href="/publish"
          >
            <PencilLine aria-hidden="true" className="size-4" strokeWidth={2.2} />
            {copy.publishAction}
          </Link>
        </div>
      </section>

      {copy.quickGuide.length > 0 && (
        <section className="space-y-3 px-4 py-3">
          <h2 className="text-base font-semibold text-sy-text">{copy.quickGuideTitle}</h2>
          <div className="grid grid-cols-3 gap-2">
            {copy.quickGuide.map((item, index) => (
              <IconCard
                description={item.description}
                icon={quickGuideIcons[index] ?? MapPinned}
                key={item.title}
                title={item.title}
              />
            ))}
          </div>
        </section>
      )}

      {copy.scenes.length > 0 && (
        <section className="space-y-3 px-4 py-3">
          <h2 className="text-base font-semibold text-sy-text">{copy.sceneTitle}</h2>
          <div className="space-y-2">
            {copy.scenes.map((item, index) => (
              <article
                className="flex items-start gap-3 rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm"
                key={item.title}
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
                  {(() => {
                    const Icon = sceneIcons[index] ?? Utensils;
                    return <Icon aria-hidden="true" className="size-4.5" strokeWidth={2.2} />;
                  })()}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-sy-text">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-sy-text-secondary">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {copy.tips.length > 0 && (
        <section className="px-4 py-3">
          <div className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
            <h2 className="text-base font-semibold text-sy-text">{copy.tipsTitle}</h2>
            <ul className="mt-3 space-y-3">
              {copy.tips.map((tip) => (
                <li className="flex gap-2 text-sm leading-6 text-sy-text-secondary" key={tip}>
                  <BadgeCheck
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-sy-primary"
                    strokeWidth={2.2}
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="px-4 pt-3 pb-3">
        <div className="rounded-sy-lg bg-sy-primary-light p-4">
          <h2 className="text-base font-semibold text-sy-text">{copy.publishCardTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-sy-text-secondary">
            {copy.publishCardDescription}
          </p>
          <Link
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground shadow-sy-sm"
            href="/publish"
          >
            <PencilLine aria-hidden="true" className="size-4" strokeWidth={2.2} />
            {copy.publishAction}
          </Link>
        </div>
      </section>
    </main>
  );
}
