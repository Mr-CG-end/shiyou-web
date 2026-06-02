import type { ReviewInteractionState } from '@/content/mock/review-detail';

export type ReviewInteractionPatch = {
  dislikeCount: number;
  likeCount: number;
  state: ReviewInteractionState;
};

export type ReviewInteractionTarget = {
  dislikes: number;
  interactionState: ReviewInteractionState;
  likes: number;
};

export function applyReviewInteraction<T extends ReviewInteractionTarget>(
  target: T,
  patch: ReviewInteractionPatch,
): T {
  return {
    ...target,
    dislikes: patch.dislikeCount,
    interactionState: patch.state,
    likes: patch.likeCount,
  };
}

export function shouldRemoveFromLikedList(state: ReviewInteractionState): boolean {
  return state !== 'liked';
}
