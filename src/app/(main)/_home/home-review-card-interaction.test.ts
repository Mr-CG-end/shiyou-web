import { describe, expect, it } from 'vitest';
import {
  canStartHomeReviewLikeRequest,
  resolveHomeReviewLikeStateFromVoteResult,
} from './home-review-card-interaction';

describe('resolveHomeReviewLikeStateFromVoteResult', () => {
  it('uses the backend vote response as the authoritative like state', () => {
    expect(
      resolveHomeReviewLikeStateFromVoteResult({
        interactionState: 'none',
        likeCount: 889,
      }),
    ).toEqual({ isLiked: false, likeCount: 889 });
  });

  it('blocks a repeated like request while the previous toggle is pending', () => {
    expect(canStartHomeReviewLikeRequest(false)).toBe(true);
    expect(canStartHomeReviewLikeRequest(true)).toBe(false);
  });
});
