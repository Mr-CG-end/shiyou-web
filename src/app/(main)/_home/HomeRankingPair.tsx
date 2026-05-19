import { ChevronRight, Heart, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import { homeRankedReviews, homeRankedStores } from '@/content/mock/mobile-home';
import type { RankedReview, RankedStore } from '@/content/mock/mobile-home';

const RANK_BG_CLASSES = ['bg-sy-rank-gold', 'bg-sy-rank-silver', 'bg-sy-rank-bronze'];

function RankBadge(props: { rank: number }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sy-full text-[11px] font-semibold text-white ${
        RANK_BG_CLASSES[props.rank - 1] ?? 'bg-sy-text-placeholder'
      }`}
    >
      {props.rank}
    </span>
  );
}

function StoreEntry(props: { item: RankedStore }) {
  const copy = appCopy.homePage.rankings.stores;
  return (
    <li>
      <Link
        className="-mx-1 flex items-center gap-2 rounded-sy-md px-1 py-0.5 transition-colors hover:bg-sy-primary-light/40"
        href={`/store/${props.item.id}`}
      >
        <RankBadge rank={props.item.rank} />
        <div className="relative size-8 overflow-hidden rounded-sy-md bg-sy-primary-light">
          <Image
            alt={props.item.name}
            className="object-cover"
            fill
            sizes="32px"
            src={props.item.thumb}
          />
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
        <div className="relative size-8 shrink-0 overflow-hidden rounded-sy-full bg-sy-primary-light">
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

export function HomeRankingPair() {
  const copy = appCopy.homePage.rankings;
  return (
    <section className="px-4">
      <div className="grid grid-cols-2 gap-3">
        <article className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
          <header className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sy-text">{copy.stores.title}</h2>
            <Link
              className="flex items-center text-[11px] text-sy-text-secondary transition-colors hover:text-sy-primary"
              href="/rankings?type=shop_score"
            >
              {copy.moreLink}
              <ChevronRight aria-hidden="true" className="size-3" strokeWidth={2} />
            </Link>
          </header>
          <ul className="space-y-2">
            {homeRankedStores.slice(0, 3).map((item) => (
              <StoreEntry item={item} key={item.id} />
            ))}
          </ul>
        </article>
        <article className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
          <header className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sy-text">{copy.reviews.title}</h2>
            <Link
              className="flex items-center text-[11px] text-sy-text-secondary transition-colors hover:text-sy-primary"
              href="/rankings?type=review_hot"
            >
              {copy.moreLink}
              <ChevronRight aria-hidden="true" className="size-3" strokeWidth={2} />
            </Link>
          </header>
          <ul className="space-y-2">
            {homeRankedReviews.slice(0, 3).map((item) => (
              <ReviewEntry item={item} key={item.id} />
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
