import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import { homeReviewFeed } from '@/content/mock/mobile-home';
import { HomeReviewCard } from './HomeReviewCard';

export function HomeReviewFeed() {
  const copy = appCopy.homePage.feed;

  if (homeReviewFeed.length === 0) {
    return (
      <section
        aria-label="推荐评价"
        className="flex flex-col items-center justify-center px-4 py-16"
      >
        <p className="text-sm text-sy-text-secondary">{copy.emptyState}</p>
        <Link
          className="mt-4 inline-flex items-center gap-2 rounded-sy-full bg-sy-primary px-6 py-2 text-sm font-medium text-sy-primary-foreground shadow-sy-sm"
          href="/publish"
        >
          <Pencil aria-hidden="true" className="size-4" strokeWidth={2} />
          {copy.publishFirstReview}
        </Link>
      </section>
    );
  }

  return (
    <section aria-label="推荐评价" className="space-y-3 px-4 pb-12">
      {homeReviewFeed.map((item) => (
        <HomeReviewCard item={item} key={item.id} />
      ))}
    </section>
  );
}
