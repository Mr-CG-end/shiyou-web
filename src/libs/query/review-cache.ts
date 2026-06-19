import type { QueryClient, QueryFilters } from '@tanstack/react-query';
import type { ReviewInteractionState } from '@/types/review-detail';

type ReviewInteractionPatch = {
  likeCount: number;
  state: ReviewInteractionState;
};

type ReviewInteractionTarget = {
  interactionState: ReviewInteractionState;
  likes: number;
};

const profileDisplayQueryFilters: QueryFilters[] = [
  { queryKey: ['review-detail'] },
  { queryKey: ['review-comments'] },
  { queryKey: ['home-snapshot'] },
  {
    predicate: ({ queryKey }) => {
      const [scope, query] = queryKey;
      return (
        scope === 'search-results' &&
        typeof query === 'object' &&
        query !== null &&
        'tab' in query &&
        query.tab === 'review'
      );
    },
  },
  { queryKey: ['profile-likes'] },
  { queryKey: ['store-reviews'] },
  { queryKey: ['home-review-rankings'] },
];

const reviewSearchFilter: QueryFilters = {
  predicate: ({ queryKey }) => {
    const [scope, query] = queryKey;
    return (
      scope === 'search-results' &&
      typeof query === 'object' &&
      query !== null &&
      'tab' in query &&
      query.tab === 'review'
    );
  },
};

async function cancelThenInvalidate(
  queryClient: QueryClient,
  filters: QueryFilters[],
): Promise<void> {
  await Promise.allSettled(filters.map((filter) => queryClient.cancelQueries(filter)));
  await Promise.allSettled(filters.map((filter) => queryClient.invalidateQueries(filter)));
}

async function runBestEffortCacheSync(synchronize: () => Promise<void>): Promise<void> {
  try {
    await synchronize();
  } catch {
    // The API mutation has already succeeded. Cache maintenance must not change that result.
  }
}

export async function invalidateProfileDisplayCaches(queryClient: QueryClient): Promise<void> {
  await Promise.allSettled(
    profileDisplayQueryFilters.map((filters) => queryClient.cancelQueries(filters)),
  );
  await Promise.allSettled(
    profileDisplayQueryFilters.map((filters) => queryClient.invalidateQueries(filters)),
  );
}

export async function syncReviewCachesAfterPublish(
  queryClient: QueryClient,
  storeId: string,
): Promise<void> {
  await runBestEffortCacheSync(() =>
    cancelThenInvalidate(queryClient, [
      { queryKey: ['home-snapshot'] },
      reviewSearchFilter,
      { queryKey: ['store-reviews', storeId] },
      { queryKey: ['profile-likes'] },
      { queryKey: ['home-review-rankings'] },
      { queryKey: ['home-shop-rankings'] },
    ]),
  );
}

function reviewEntityFilter(scope: 'review-comments' | 'review-detail', reviewId: string) {
  return {
    predicate: ({ queryKey }) => queryKey[0] === scope && queryKey[2] === reviewId,
  } satisfies QueryFilters;
}

export async function syncReviewCachesAfterDelete(
  queryClient: QueryClient,
  reviewId: string,
): Promise<void> {
  await runBestEffortCacheSync(async () => {
    const detailFilter = reviewEntityFilter('review-detail', reviewId);
    const commentsFilter = reviewEntityFilter('review-comments', reviewId);
    const projectionFilters: QueryFilters[] = [
      { queryKey: ['home-snapshot'] },
      reviewSearchFilter,
      { queryKey: ['store-reviews'] },
      { queryKey: ['profile-likes'] },
      { queryKey: ['home-review-rankings'] },
      { queryKey: ['home-shop-rankings'] },
    ];

    await Promise.allSettled(
      [detailFilter, commentsFilter, ...projectionFilters].map((filter) =>
        queryClient.cancelQueries(filter),
      ),
    );
    queryClient.removeQueries(detailFilter);
    queryClient.removeQueries(commentsFilter);
    removeReviewFromProfileLikesCache(queryClient, reviewId);
    await Promise.allSettled(
      projectionFilters.map((filter) => queryClient.invalidateQueries(filter)),
    );
  });
}

export async function syncReviewCachesAfterEdit(
  queryClient: QueryClient,
  reviewId: string,
  content: string,
): Promise<void> {
  await runBestEffortCacheSync(async () => {
    const detailFilter = reviewEntityFilter('review-detail', reviewId);
    const projectionFilters: QueryFilters[] = [
      { queryKey: ['home-snapshot'] },
      reviewSearchFilter,
      { queryKey: ['store-reviews'] },
      { queryKey: ['profile-likes'] },
      { queryKey: ['home-review-rankings'] },
    ];

    await Promise.allSettled(
      [detailFilter, ...projectionFilters].map((filter) => queryClient.cancelQueries(filter)),
    );
    queryClient.setQueriesData<{ content: string }>(detailFilter, (current) =>
      current ? { ...current, content } : current,
    );
    await Promise.allSettled(
      projectionFilters.map((filter) => queryClient.invalidateQueries(filter)),
    );
  });
}

type ReviewDetailInteractionCacheData = {
  interactionState: ReviewInteractionState;
  metrics: {
    likes: number;
  };
};

export async function syncReviewCachesAfterAuthoritativeVote(
  queryClient: QueryClient,
  reviewId: string,
  result: { interactionState: ReviewInteractionState; likeCount: number },
): Promise<void> {
  await runBestEffortCacheSync(async () => {
    const detailFilter = reviewEntityFilter('review-detail', reviewId);
    const projectionFilters: QueryFilters[] = [
      { queryKey: ['home-snapshot'] },
      reviewSearchFilter,
      { queryKey: ['store-reviews'] },
      { queryKey: ['profile-likes'] },
      { queryKey: ['home-review-rankings'] },
    ];

    await Promise.allSettled(
      [detailFilter, ...projectionFilters].map((filter) => queryClient.cancelQueries(filter)),
    );
    queryClient.setQueriesData<ReviewDetailInteractionCacheData>(detailFilter, (current) =>
      current
        ? {
            ...current,
            metrics: { ...current.metrics, likes: result.likeCount },
          }
        : current,
    );
    await Promise.allSettled(
      [detailFilter, ...projectionFilters].map((filter) =>
        queryClient.invalidateQueries(filter),
      ),
    );
  });
}

export async function syncReviewCachesAfterAcceptedUnlike(
  queryClient: QueryClient,
  reviewId: string,
): Promise<void> {
  await runBestEffortCacheSync(async () => {
    const detailFilter = reviewEntityFilter('review-detail', reviewId);
    const projectionFilters: QueryFilters[] = [
      { queryKey: ['home-snapshot'] },
      reviewSearchFilter,
      { queryKey: ['store-reviews'] },
      { queryKey: ['profile-likes'] },
      { queryKey: ['home-review-rankings'] },
    ];

    await Promise.allSettled(
      [detailFilter, ...projectionFilters].map((filter) => queryClient.cancelQueries(filter)),
    );
    removeReviewFromProfileLikesCache(queryClient, reviewId);
    await Promise.allSettled(
      [detailFilter, ...projectionFilters].map((filter) => queryClient.invalidateQueries(filter)),
    );
  });
}

export function applyReviewInteraction<T extends ReviewInteractionTarget>(
  target: T,
  patch: ReviewInteractionPatch,
): T {
  return {
    ...target,
    interactionState: patch.state,
    likes: patch.likeCount,
  };
}

export function shouldRemoveFromLikedList(state: ReviewInteractionState): boolean {
  return state !== 'liked';
}

type ProfileLikesCacheData = {
  items: { id: string }[];
};

type ProfileLikesQueryResultCacheData =
  | {
      data: ProfileLikesCacheData;
      ok: true;
    }
  | {
      ok: false;
    };

type ProfileLikesCachedValue = ProfileLikesCacheData | ProfileLikesQueryResultCacheData;

function removeReviewFromProfileLikesData(
  current: ProfileLikesCacheData,
  reviewId: string,
): ProfileLikesCacheData {
  return {
    ...current,
    items: current.items.filter((item) => item.id !== reviewId),
  };
}

export function removeReviewFromProfileLikesCache(
  queryClient: QueryClient,
  reviewId: string,
): void {
  queryClient.setQueriesData<ProfileLikesCachedValue>(
    { queryKey: ['profile-likes'] },
    (current) => {
      if (!current) {
        return current;
      }
      if ('items' in current) {
        return removeReviewFromProfileLikesData(current, reviewId);
      }
      if (current.ok) {
        return {
          ...current,
          data: removeReviewFromProfileLikesData(current.data, reviewId),
        };
      }
      return current;
    },
  );
}

export function syncProfileLikesCacheAfterReviewVote(
  queryClient: QueryClient,
  reviewId: string,
  state: ReviewInteractionState,
): void {
  if (shouldRemoveFromLikedList(state)) {
    removeReviewFromProfileLikesCache(queryClient, reviewId);
  }
  void queryClient.invalidateQueries({ queryKey: ['profile-likes'] });
}
