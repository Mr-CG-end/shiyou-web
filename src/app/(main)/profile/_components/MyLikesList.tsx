'use client';

import { appCopy } from '@/content/copy';
import { getMyLikes } from '@/libs/api/profile';
import { HomeReviewCard } from '../../_home/HomeReviewCard';
import { ProfileReviewFeed } from './ProfileReviewFeed';

export function MyLikesList() {
  const likesCopy = appCopy.profilePage.likesPage;

  return (
    <section className="px-4 py-4">
      <ProfileReviewFeed
        fetchData={getMyLikes}
        renderItem={(item) => <HomeReviewCard item={item} key={item.id} />}
        emptyText={likesCopy.empty}
        emptyIllustration="/assets/illustrations/profile/profile-likes-empty-cartoon-b.webp"
        emptyIllustrationAlt={likesCopy.emptyIllustrationAlt}
        emptyCtaText={likesCopy.goExplore}
        emptyCtaHref="/"
      />
    </section>
  );
}
