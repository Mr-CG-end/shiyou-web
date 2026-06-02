'use client';

import { appCopy } from '@/content/copy';
import { getMyReviews } from '@/libs/api/profile';
import { MyReviewItem } from './MyReviewItem';
import { ProfileReviewFeed } from './ProfileReviewFeed';

export function MyReviewsList() {
  const reviewsCopy = appCopy.profilePage.reviewsPage;

  return (
    <section className="px-4 py-4">
      <ProfileReviewFeed
        fetchData={getMyReviews}
        renderItem={(item, onRemove) => (
          <MyReviewItem item={item} key={item.id} onRemove={onRemove} />
        )}
        emptyText={reviewsCopy.empty}
        emptyIllustration="/assets/illustrations/profile/profile-reviews-empty-cartoon-b.webp"
        emptyIllustrationAlt={reviewsCopy.emptyIllustrationAlt}
        emptyCtaText={reviewsCopy.publishCta}
        emptyCtaHref="/publish"
      />
    </section>
  );
}
