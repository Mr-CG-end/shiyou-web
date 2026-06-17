import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';
import {
  applyReviewInteraction,
  removeReviewFromProfileLikesCache,
  shouldRemoveFromLikedList,
  syncProfileLikesCacheAfterReviewVote,
} from './review-cache';

describe('review cache helpers', () => {
  it('updates interaction state and counts from backend reaction result', () => {
    expect(
      applyReviewInteraction(
        {
          interactionState: 'none',
          likes: 4,
        },
        {
          likeCount: 5,
          state: 'liked',
        },
      ),
    ).toEqual({
      interactionState: 'liked',
      likes: 5,
    });
  });

  it('detects whether a review should be removed from liked lists', () => {
    expect(shouldRemoveFromLikedList('none')).toBe(true);
    expect(shouldRemoveFromLikedList('liked')).toBe(false);
  });

  it('removes unliked reviews from cached profile likes pages', () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(queryKeys.profileLikes(1, 20), {
      items: [{ id: '1' }, { id: '2' }],
      pagination: { hasMore: true },
    });
    queryClient.setQueryData(queryKeys.profileLikes(2, 20), {
      items: [{ id: '3' }, { id: '1' }],
      pagination: { hasMore: false },
    });

    syncProfileLikesCacheAfterReviewVote(queryClient, '1', 'none');

    expect(queryClient.getQueryData(queryKeys.profileLikes(1, 20))).toEqual({
      items: [{ id: '2' }],
      pagination: { hasMore: true },
    });
    expect(queryClient.getQueryData(queryKeys.profileLikes(2, 20))).toEqual({
      items: [{ id: '3' }],
      pagination: { hasMore: false },
    });
  });

  it('can remove a review from cached profile likes after an accepted unlike request', () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(queryKeys.profileLikes(1, 20), {
      items: [{ id: '1' }, { id: '2' }],
      pagination: { hasMore: false },
    });

    removeReviewFromProfileLikesCache(queryClient, '1');

    expect(queryClient.getQueryData(queryKeys.profileLikes(1, 20))).toEqual({
      items: [{ id: '2' }],
      pagination: { hasMore: false },
    });
  });

  it('removes a review from cached profile likes query results', () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(queryKeys.profileLikes(1, 20), {
      ok: true,
      data: {
        items: [{ id: '1' }, { id: '2' }],
        pagination: { hasMore: false },
      },
    });

    removeReviewFromProfileLikesCache(queryClient, '1');

    expect(queryClient.getQueryData(queryKeys.profileLikes(1, 20))).toEqual({
      ok: true,
      data: {
        items: [{ id: '2' }],
        pagination: { hasMore: false },
      },
    });
  });
});
