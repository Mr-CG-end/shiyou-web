import type { QueryClient } from '@tanstack/react-query';
import type { ReviewInteractionState } from '@/types/review-detail';

export type ReviewInteractionPatch = {
  likeCount: number;
  state: ReviewInteractionState;
};

export type ReviewInteractionTarget = {
  interactionState: ReviewInteractionState;
  likes: number;
};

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
