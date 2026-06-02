import { AlertCircle, ChevronRight, Heart, ImageOff, Star, Trophy } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { RankedReview, RankedStore } from '@/types/home';
import { getHomeRankingPanelState } from './home-ranking-state';
import type { HomeRankingPanelState } from './home-ranking-state';
import { useHomeRankings } from './home-rankings';

const SKELETON_ROWS = ['ranking-skeleton-1', 'ranking-skeleton-2', 'ranking-skeleton-3'] as const;

function StoreEntry(props: { item: RankedStore }) {
  const copy = appCopy.homePage.rankings.stores;
  const [thumbFailed, setThumbFailed] = useState(false);
  return (
    <li>
      <Link
        className="-mx-1 flex items-center gap-2 rounded-sy-md px-1 py-0.5 transition-colors hover:bg-sy-primary-light/40"
        href={`/store/${props.item.id}`}
      >
        <div className="bg-sy-bg-secondary relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border">
          {!props.item.thumb || thumbFailed ? (
            <ImageOff className="size-3.5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
          ) : (
            <Image
              alt={props.item.name}
              className="object-cover"
              fill
              onError={() => {
                setThumbFailed(true);
              }}
              sizes="32px"
              src={props.item.thumb}
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            aria-label={copy.rankAriaLabel(props.item.rank)}
            className="truncate text-[13px] font-medium text-sy-text"
          >
            {props.item.name}
          </p>
          <p className="flex items-center gap-1 text-[11px] text-sy-text-secondary">
            <Star
              aria-hidden="true"
              className="size-3 fill-sy-primary text-sy-primary"
              strokeWidth={2}
            />
            <span>{props.item.rating.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span>{copy.priceTemplate(props.item.pricePerPerson)}</span>
          </p>
        </div>
      </Link>
    </li>
  );
}

function ReviewEntry(props: { item: RankedReview }) {
  const copy = appCopy.homePage.rankings.reviews;
  return (
    <li>
      <Link
        className="-mx-1 flex items-center gap-2 rounded-sy-md px-1 py-0.5 transition-colors hover:bg-sy-primary-light/40"
        href={`/review/${props.item.id}`}
      >
        <div className="relative size-8 shrink-0 overflow-hidden rounded-sy-md bg-sy-primary-light">
          <Image
            alt={props.item.authorName}
            className="object-cover"
            fill
            sizes="32px"
            src={props.item.authorAvatar}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p
            aria-label={copy.rankAriaLabel(props.item.rank)}
            className="truncate text-[13px] font-medium text-sy-text"
          >
            {props.item.title}
          </p>
          <p className="truncate text-[11px] text-sy-text-secondary">{props.item.description}</p>
        </div>
        <span
          aria-label={copy.likesTemplate(props.item.likeCount)}
          className="flex shrink-0 items-center gap-0.5 text-[11px] text-sy-text-secondary"
        >
          <Heart aria-hidden="true" className="size-3" strokeWidth={2} />
          {props.item.likeCount}
        </span>
      </Link>
    </li>
  );
}

function RankingCardShell(props: { children: React.ReactNode; href: string; title: string }) {
  const copy = appCopy.homePage.rankings;
  return (
    <article className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-sy-text">{props.title}</h2>
        <Link
          className="flex items-center text-[11px] text-sy-text-secondary transition-colors hover:text-sy-primary"
          href={props.href}
        >
          {copy.moreLink}
          <ChevronRight aria-hidden="true" className="size-3" strokeWidth={2} />
        </Link>
      </header>
      {props.children}
    </article>
  );
}

function RankingCardSkeleton(props: { ariaLabel: string }) {
  return (
    <ul aria-busy="true" aria-label={props.ariaLabel} className="space-y-2">
      {SKELETON_ROWS.map((key) => (
        <li className="flex animate-pulse items-center gap-2" key={key}>
          <div className="size-8 shrink-0 rounded-sy-md bg-sy-primary-light" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-3 w-4/5 rounded-sy-sm bg-sy-primary-light" />
            <div className="h-2.5 w-3/5 rounded-sy-sm bg-sy-primary-light" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function RankingCardState(props: {
  message: string;
  state: Exclude<HomeRankingPanelState, 'loading' | 'ready'>;
}) {
  const Icon = props.state === 'error' ? AlertCircle : Trophy;
  return (
    <div className="flex min-h-24 flex-col items-center justify-center gap-2 text-center">
      <Icon aria-hidden="true" className="size-5 text-sy-text-placeholder" strokeWidth={2} />
      <p className="text-xs text-sy-text-secondary">{props.message}</p>
    </div>
  );
}

function StoreRankingBody(props: {
  errorMessage: string | null;
  isLoading: boolean;
  items: RankedStore[];
}) {
  const copy = appCopy.homePage.rankings.stores;
  const state = getHomeRankingPanelState({
    errorMessage: props.errorMessage,
    isLoading: props.isLoading,
    itemCount: props.items.length,
  });

  if (state === 'loading') {
    return <RankingCardSkeleton ariaLabel={copy.loadingAriaLabel} />;
  }
  if (state === 'error' || state === 'empty') {
    return (
      <RankingCardState
        message={state === 'error' ? copy.errorState : copy.emptyState}
        state={state}
      />
    );
  }
  return (
    <ul className="space-y-2">
      {props.items.slice(0, 3).map((item) => (
        <StoreEntry item={item} key={item.id} />
      ))}
    </ul>
  );
}

function ReviewRankingBody(props: {
  errorMessage: string | null;
  isLoading: boolean;
  items: RankedReview[];
}) {
  const copy = appCopy.homePage.rankings.reviews;
  const state = getHomeRankingPanelState({
    errorMessage: props.errorMessage,
    isLoading: props.isLoading,
    itemCount: props.items.length,
  });

  if (state === 'loading') {
    return <RankingCardSkeleton ariaLabel={copy.loadingAriaLabel} />;
  }
  if (state === 'error' || state === 'empty') {
    return (
      <RankingCardState
        message={state === 'error' ? copy.errorState : copy.emptyState}
        state={state}
      />
    );
  }
  return (
    <ul className="space-y-2">
      {props.items.slice(0, 3).map((item) => (
        <ReviewEntry item={item} key={item.id} />
      ))}
    </ul>
  );
}

export function HomeRankingPair() {
  const copy = appCopy.homePage.rankings;
  const {
    isReviewsLoading,
    isStoresLoading,
    rankedReviews,
    rankedStores,
    reviewsError,
    storesError,
  } = useHomeRankings();

  return (
    <section className="px-4">
      <div className="grid grid-cols-2 gap-3">
        <RankingCardShell href="/rankings?type=review_hot" title={copy.reviews.title}>
          <ReviewRankingBody
            errorMessage={reviewsError}
            isLoading={isReviewsLoading}
            items={rankedReviews}
          />
        </RankingCardShell>
        <RankingCardShell href="/rankings?type=shop_score" title={copy.stores.title}>
          <StoreRankingBody
            errorMessage={storesError}
            isLoading={isStoresLoading}
            items={rankedStores}
          />
        </RankingCardShell>
      </div>
    </section>
  );
}
