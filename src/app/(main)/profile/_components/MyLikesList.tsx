'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { appCopy } from '@/content/copy';
import { getMyLikes } from '@/libs/api/profile';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import { HomeReviewCard } from '../../_home/HomeReviewCard';
import { ProfileReviewFeed } from './ProfileReviewFeed';

export function MyLikesList() {
  const queryClient = useQueryClient();
  const likesCopy = appCopy.profilePage.likesPage;
  const fetchCachedLikes = useCallback(
    async (page: number, size: number) =>
      queryClient.fetchQuery({
        queryFn: async () => getMyLikes(page, size),
        queryKey: queryKeys.profileLikes(page, size),
        staleTime: QUERY_STALE_TIME.profileList,
      }),
    [queryClient],
  );

  return (
    <section className="px-4 py-4">
      <ProfileReviewFeed
        fetchData={fetchCachedLikes}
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
