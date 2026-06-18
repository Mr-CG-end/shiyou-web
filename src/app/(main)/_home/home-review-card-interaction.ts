import type { ReviewFeedItem } from '@/types/home';

export function resolveHomeReviewLikeStateFromVoteResult(result: {
  interactionState: ReviewFeedItem['interactionState'];
  likeCount: number;
}) {
  return {
    isLiked: result.interactionState === 'liked',
    likeCount: result.likeCount,
  };
}

export function canStartHomeReviewLikeRequest(isLiking: boolean): boolean {
  return !isLiking;
}
