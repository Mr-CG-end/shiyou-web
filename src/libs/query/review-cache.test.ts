import { describe, expect, it } from 'vitest';
import { applyReviewInteraction, shouldRemoveFromLikedList } from './review-cache';

describe('review cache helpers', () => {
  it('updates interaction state and counts from backend reaction result', () => {
    expect(
      applyReviewInteraction(
        {
          dislikes: 1,
          interactionState: 'none',
          likes: 4,
        },
        {
          dislikeCount: 1,
          likeCount: 5,
          state: 'liked',
        },
      ),
    ).toEqual({
      dislikes: 1,
      interactionState: 'liked',
      likes: 5,
    });
  });

  it('detects whether a review should be removed from liked lists', () => {
    expect(shouldRemoveFromLikedList('none')).toBe(true);
    expect(shouldRemoveFromLikedList('disliked')).toBe(true);
    expect(shouldRemoveFromLikedList('liked')).toBe(false);
  });
});
