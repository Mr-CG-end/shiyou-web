'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { appCopy } from '@/content/copy';
import { getMyLikes } from '@/libs/api/profile';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import { MyLikeItem } from './MyLikeItem';
import { ProfileReviewFeed } from './ProfileReviewFeed';

export function MyLikesList() {
  const queryClient = useQueryClient();
  const likesCopy = appCopy.profilePage.likesPage;
  const fetchCachedLikes = useCallback(
    async (page: number, size: number) => {
      const result = await queryClient.fetchQuery({
        queryFn: async () => {
          const likes = await getMyLikes(page, size);
          return likes;
        },
        queryKey: queryKeys.profileLikes(page, size),
        staleTime: QUERY_STALE_TIME.profileList,
      });
      return result;
    },
    [queryClient],
  );

  return (
    <section className="px-4 py-4">
      <ProfileReviewFeed
        fetchData={fetchCachedLikes}
        renderItem={(item, onRemove) => (
          <MyLikeItem item={item} key={item.id} onRemove={onRemove} />
        )}
        emptyText={likesCopy.empty}
        emptyIllustration="/assets/illustrations/profile/profile-likes-empty-cartoon-b.webp"
        emptyIllustrationAlt={likesCopy.emptyIllustrationAlt}
        emptyCtaText={likesCopy.goExplore}
        emptyCtaHref="/"
      />
    </section>
  );
}
