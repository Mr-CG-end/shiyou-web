import { QueryClient } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from './keys';
import {
  applyReviewInteraction,
  invalidateProfileDisplayCaches,
  removeReviewFromProfileLikesCache,
  shouldRemoveFromLikedList,
  syncReviewCachesAfterAcceptedUnlike,
  syncReviewCachesAfterDelete,
  syncReviewCachesAfterEdit,
  syncReviewCachesAfterAuthoritativeVote,
  syncReviewCachesAfterPublish,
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

  it('invalidates caches that display review author profiles', async () => {
    const queryClient = new QueryClient();
    const affectedKeys = [
      queryKeys.reviewDetail('1', 'guest'),
      queryKeys.comments('1', 'guest', 1, 20),
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
      queryKeys.profileLikes(1, 20),
      queryKeys.storeReviews('2', { page: 1, size: 20 }),
      queryKeys.homeReviewRankings(4, '30d', 3),
    ];
    const unaffectedKeys = [
      queryKeys.homeShopRankings(4, '30d', 3),
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'shop',
      }),
    ];

    for (const queryKey of [...affectedKeys, ...unaffectedKeys]) {
      queryClient.setQueryData(queryKey, { value: queryKey[0] });
    }

    await invalidateProfileDisplayCaches(queryClient);

    for (const queryKey of affectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    for (const queryKey of unaffectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(false);
    }
  });

  it('cancels stale review fetches before invalidating profile display caches', async () => {
    const queryClient = new QueryClient();
    const reviewSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'review',
    });
    const shopSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'shop',
    });
    const reviewResponse = Promise.withResolvers<{ source: string }>();
    const shopResponse = Promise.withResolvers<{ source: string }>();
    const reviewFetch = queryClient.fetchQuery({
      queryKey: reviewSearchKey,
      queryFn: () => reviewResponse.promise,
      staleTime: Number.POSITIVE_INFINITY,
    });
    const shopFetch = queryClient.fetchQuery({
      queryKey: shopSearchKey,
      queryFn: () => shopResponse.promise,
      staleTime: Number.POSITIVE_INFINITY,
    });
    const reviewFetchSettled = Promise.allSettled([reviewFetch]);
    const shopFetchSettled = Promise.allSettled([shopFetch]);

    await invalidateProfileDisplayCaches(queryClient);
    reviewResponse.resolve({ source: 'old-review' });
    shopResponse.resolve({ source: 'old-shop' });
    await Promise.all([reviewFetchSettled, shopFetchSettled]);

    expect(queryClient.getQueryData(reviewSearchKey)).toBeUndefined();
    expect(queryClient.getQueryState(reviewSearchKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryData(shopSearchKey)).toEqual({ source: 'old-shop' });
    expect(queryClient.getQueryState(shopSearchKey)?.isInvalidated).toBe(false);

    const freshReviewRequest = vi.fn().mockResolvedValue({ source: 'fresh-review' });
    await expect(
      queryClient.fetchQuery({
        queryKey: reviewSearchKey,
        queryFn: freshReviewRequest,
        staleTime: Number.POSITIVE_INFINITY,
      }),
    ).resolves.toEqual({ source: 'fresh-review' });
    expect(freshReviewRequest).toHaveBeenCalledTimes(1);
  });

  it('invalidates publish projections for the exact store after cancelling stale fetches', async () => {
    const queryClient = new QueryClient();
    const targetStoreKey = queryKeys.storeReviews('2', { page: 1, size: 20 });
    const otherStoreKey = queryKeys.storeReviews('3', { page: 1, size: 20 });
    const reviewSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'review',
    });
    const shopSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'shop',
    });
    const affectedKeys = [
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      reviewSearchKey,
      targetStoreKey,
      queryKeys.profileLikes(1, 20),
      queryKeys.homeReviewRankings(4, '30d', 3),
      queryKeys.homeShopRankings(4, '30d', 3),
    ];
    const unaffectedKeys = [
      queryKeys.reviewDetail('1', 'guest'),
      queryKeys.comments('1', 'guest', 1, 20),
      otherStoreKey,
      shopSearchKey,
    ];

    for (const queryKey of [...affectedKeys, ...unaffectedKeys]) {
      queryClient.setQueryData(queryKey, { source: 'cached' });
    }

    const staleResponse = Promise.withResolvers<{ source: string }>();
    const staleFetch = queryClient.fetchQuery({
      queryFn: () => staleResponse.promise,
      queryKey: reviewSearchKey,
    });
    const staleFetchSettled = Promise.allSettled([staleFetch]);

    await syncReviewCachesAfterPublish(queryClient, '2');
    staleResponse.resolve({ source: 'stale' });
    await staleFetchSettled;

    for (const queryKey of affectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    for (const queryKey of unaffectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(false);
    }
    expect(queryClient.getQueryData(reviewSearchKey)).not.toEqual({ source: 'stale' });
  });

  it('removes a deleted review across viewer scopes without affecting other review details', async () => {
    const queryClient = new QueryClient();
    const deletedDetailKeys = [
      queryKeys.reviewDetail('12', 'guest'),
      queryKeys.reviewDetail('12', 'session:abc'),
      queryKeys.reviewDetail('12', 'user:7'),
    ];
    const deletedCommentKeys = [
      queryKeys.comments('12', 'guest', 1, 20),
      queryKeys.comments('12', 'user:7', 2, 20),
    ];
    const otherDetailKey = queryKeys.reviewDetail('13', 'user:7');
    const otherCommentKey = queryKeys.comments('13', 'user:7', 1, 20);
    const reviewSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'review',
    });
    const shopSearchKey = queryKeys.searchResults({
      keyword: '食堂',
      page: 1,
      pageSize: 20,
      schoolId: 4,
      tab: 'shop',
    });
    const invalidatedKeys = [
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      reviewSearchKey,
      queryKeys.storeReviews('2', { page: 1, size: 20 }),
      queryKeys.profileLikes(1, 20),
      queryKeys.profileLikes(2, 20),
      queryKeys.homeReviewRankings(4, '30d', 3),
      queryKeys.homeShopRankings(4, '30d', 3),
    ];

    for (const queryKey of [...deletedDetailKeys, ...deletedCommentKeys]) {
      queryClient.setQueryData(queryKey, { id: '12' });
    }
    queryClient.setQueryData(otherDetailKey, { id: '13', content: '保留' });
    queryClient.setQueryData(otherCommentKey, { comments: [{ id: 'comment-13' }] });
    queryClient.setQueryData(invalidatedKeys[0]!, { source: 'home' });
    queryClient.setQueryData(reviewSearchKey, { source: 'review-search' });
    queryClient.setQueryData(invalidatedKeys[2]!, { source: 'store' });
    queryClient.setQueryData(queryKeys.profileLikes(1, 20), {
      items: [{ id: '12' }, { id: '13' }],
    });
    queryClient.setQueryData(queryKeys.profileLikes(2, 20), {
      data: { items: [{ id: '14' }, { id: '12' }] },
      ok: true,
    });
    queryClient.setQueryData(invalidatedKeys[5]!, { source: 'review-rankings' });
    queryClient.setQueryData(invalidatedKeys[6]!, { source: 'shop-rankings' });
    queryClient.setQueryData(shopSearchKey, { source: 'shop-search' });

    await syncReviewCachesAfterDelete(queryClient, '12');

    for (const queryKey of [...deletedDetailKeys, ...deletedCommentKeys]) {
      expect(queryClient.getQueryState(queryKey)).toBeUndefined();
    }
    expect(queryClient.getQueryData(otherDetailKey)).toEqual({ id: '13', content: '保留' });
    expect(queryClient.getQueryData(otherCommentKey)).toEqual({
      comments: [{ id: 'comment-13' }],
    });
    expect(queryClient.getQueryData(queryKeys.profileLikes(1, 20))).toEqual({
      items: [{ id: '13' }],
    });
    expect(queryClient.getQueryData(queryKeys.profileLikes(2, 20))).toEqual({
      data: { items: [{ id: '14' }] },
      ok: true,
    });
    for (const queryKey of invalidatedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    expect(queryClient.getQueryState(shopSearchKey)?.isInvalidated).toBe(false);
  });

  it('updates edited content across viewer scopes without touching comments or shop rankings', async () => {
    const queryClient = new QueryClient();
    const targetDetailKeys = [
      queryKeys.reviewDetail('12', 'guest'),
      queryKeys.reviewDetail('12', 'session:abc'),
      queryKeys.reviewDetail('12', 'user:7'),
    ];
    const otherDetailKey = queryKeys.reviewDetail('13', 'user:7');
    const commentsKey = queryKeys.comments('12', 'user:7', 1, 20);
    const shopRankingsKey = queryKeys.homeShopRankings(4, '30d', 3);
    const affectedKeys = [
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
      queryKeys.storeReviews('2', { page: 1, size: 20 }),
      queryKeys.profileLikes(1, 20),
      queryKeys.homeReviewRankings(4, '30d', 3),
    ];

    for (const queryKey of targetDetailKeys) {
      queryClient.setQueryData(queryKey, { id: '12', content: '旧正文' });
    }
    queryClient.setQueryData(otherDetailKey, { id: '13', content: '其他正文' });
    queryClient.setQueryData(commentsKey, { comments: [{ id: 'comment-1' }] });
    queryClient.setQueryData(shopRankingsKey, { items: [{ id: 'shop-1' }] });
    for (const queryKey of affectedKeys) {
      queryClient.setQueryData(queryKey, { source: queryKey[0] });
    }
    const staleResponse = Promise.withResolvers<{ id: string; content: string }>();
    const staleFetch = queryClient.fetchQuery({
      queryFn: () => staleResponse.promise,
      queryKey: targetDetailKeys[0]!,
    });
    const staleFetchSettled = Promise.allSettled([staleFetch]);

    await syncReviewCachesAfterEdit(queryClient, '12', '新正文');
    staleResponse.resolve({ id: '12', content: '旧请求正文' });
    await staleFetchSettled;

    for (const queryKey of targetDetailKeys) {
      expect(queryClient.getQueryData(queryKey)).toEqual({ id: '12', content: '新正文' });
    }
    expect(queryClient.getQueryData(otherDetailKey)).toEqual({ id: '13', content: '其他正文' });
    expect(queryClient.getQueryData(commentsKey)).toEqual({ comments: [{ id: 'comment-1' }] });
    expect(queryClient.getQueryState(commentsKey)?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(shopRankingsKey)?.isInvalidated).toBe(false);
    for (const queryKey of affectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });

  it('updates vote counts across viewer scopes while preserving each viewer interaction state', async () => {
    const queryClient = new QueryClient();
    const targetDetails = [
      [queryKeys.reviewDetail('12', 'guest'), 'none'],
      [queryKeys.reviewDetail('12', 'session:abc'), 'liked'],
      [queryKeys.reviewDetail('12', 'user:7'), 'none'],
    ] as const;
    const otherDetailKey = queryKeys.reviewDetail('13', 'user:7');
    const commentsKey = queryKeys.comments('12', 'user:7', 1, 20);
    const shopRankingsKey = queryKeys.homeShopRankings(4, '30d', 3);
    const affectedKeys = [
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
      queryKeys.storeReviews('2', { page: 1, size: 20 }),
      queryKeys.profileLikes(1, 20),
      queryKeys.homeReviewRankings(4, '30d', 3),
    ];

    for (const [queryKey, interactionState] of targetDetails) {
      queryClient.setQueryData(queryKey, {
        id: '12',
        interactionState,
        metrics: { commentsCount: 3, likes: 99 },
      });
    }
    queryClient.setQueryData(otherDetailKey, {
      id: '13',
      interactionState: 'none',
      metrics: { commentsCount: 1, likes: 2 },
    });
    queryClient.setQueryData(commentsKey, { comments: [{ id: 'comment-1' }] });
    queryClient.setQueryData(shopRankingsKey, { items: [{ id: 'shop-1' }] });
    for (const queryKey of affectedKeys) {
      queryClient.setQueryData(queryKey, { source: queryKey[0] });
    }

    await syncReviewCachesAfterAuthoritativeVote(queryClient, '12', {
      interactionState: 'liked',
      likeCount: 6,
    });

    for (const [queryKey, interactionState] of targetDetails) {
      expect(queryClient.getQueryData(queryKey)).toEqual({
        id: '12',
        interactionState,
        metrics: { commentsCount: 3, likes: 6 },
      });
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    expect(queryClient.getQueryData(otherDetailKey)).toMatchObject({
      id: '13',
      interactionState: 'none',
      metrics: { likes: 2 },
    });
    expect(queryClient.getQueryState(commentsKey)?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(shopRankingsKey)?.isInvalidated).toBe(false);
    for (const queryKey of affectedKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });

  it('continues delete cache maintenance when one cancellation fails', async () => {
    const queryClient = new QueryClient();
    const detailKey = queryKeys.reviewDetail('12', 'guest');
    const commentsKey = queryKeys.comments('12', 'guest', 1, 20);
    const homeKey = queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 });
    queryClient.setQueryData(detailKey, { id: '12' });
    queryClient.setQueryData(commentsKey, { items: [] });
    queryClient.setQueryData(homeKey, { items: [] });
    vi.spyOn(queryClient, 'cancelQueries').mockRejectedValueOnce(
      new Error('one cancellation failed'),
    );

    await syncReviewCachesAfterDelete(queryClient, '12');

    expect(queryClient.getQueryState(detailKey)).toBeUndefined();
    expect(queryClient.getQueryState(commentsKey)).toBeUndefined();
    expect(queryClient.getQueryState(homeKey)?.isInvalidated).toBe(true);
  });

  it('invalidates accepted unlike details without guessing a like count', async () => {
    const queryClient = new QueryClient();
    const detailKeys = [
      queryKeys.reviewDetail('12', 'guest'),
      queryKeys.reviewDetail('12', 'session:abc'),
      queryKeys.reviewDetail('12', 'user:7'),
    ];
    const otherDetailKey = queryKeys.reviewDetail('13', 'user:7');
    const commentsKey = queryKeys.comments('12', 'user:7', 1, 20);
    const shopRankingsKey = queryKeys.homeShopRankings(4, '30d', 3);
    const projectionKeys = [
      queryKeys.homeSnapshot({ page: 1, pageSize: 20, schoolId: 4 }),
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
      queryKeys.storeReviews('2', { page: 1, size: 20 }),
      queryKeys.profileLikes(1, 20),
      queryKeys.profileLikes(2, 20),
      queryKeys.homeReviewRankings(4, '30d', 3),
    ];

    for (const queryKey of detailKeys) {
      queryClient.setQueryData(queryKey, {
        id: '12',
        interactionState: 'liked',
        metrics: { likes: 6 },
      });
    }
    queryClient.setQueryData(otherDetailKey, { id: '13', metrics: { likes: 2 } });
    queryClient.setQueryData(commentsKey, { comments: [{ id: 'comment-1' }] });
    queryClient.setQueryData(shopRankingsKey, { items: [{ id: 'shop-1' }] });
    for (const queryKey of projectionKeys.slice(0, 3)) {
      queryClient.setQueryData(queryKey, { source: queryKey[0] });
    }
    queryClient.setQueryData(queryKeys.profileLikes(1, 20), {
      items: [{ id: '12' }, { id: '13' }],
    });
    queryClient.setQueryData(queryKeys.profileLikes(2, 20), {
      data: { items: [{ id: '14' }, { id: '12' }] },
      ok: true,
    });
    queryClient.setQueryData(projectionKeys[5]!, { source: 'review-rankings' });

    await syncReviewCachesAfterAcceptedUnlike(queryClient, '12');

    for (const queryKey of detailKeys) {
      expect(queryClient.getQueryData(queryKey)).toMatchObject({
        interactionState: 'liked',
        metrics: { likes: 6 },
      });
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    expect(queryClient.getQueryState(otherDetailKey)?.isInvalidated).toBe(false);
    expect(queryClient.getQueryData(queryKeys.profileLikes(1, 20))).toEqual({
      items: [{ id: '13' }],
    });
    expect(queryClient.getQueryData(queryKeys.profileLikes(2, 20))).toEqual({
      data: { items: [{ id: '14' }] },
      ok: true,
    });
    expect(queryClient.getQueryState(commentsKey)?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(shopRankingsKey)?.isInvalidated).toBe(false);
    for (const queryKey of projectionKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });

  it('treats review cache synchronization as best-effort after the API succeeds', async () => {
    const synchronizers = [
      (queryClient: QueryClient) => syncReviewCachesAfterPublish(queryClient, '2'),
      (queryClient: QueryClient) => syncReviewCachesAfterDelete(queryClient, '12'),
      (queryClient: QueryClient) => syncReviewCachesAfterEdit(queryClient, '12', '新正文'),
      (queryClient: QueryClient) =>
        syncReviewCachesAfterAuthoritativeVote(queryClient, '12', {
          interactionState: 'liked',
          likeCount: 6,
        }),
      (queryClient: QueryClient) => syncReviewCachesAfterAcceptedUnlike(queryClient, '12'),
    ];

    for (const synchronize of synchronizers) {
      const queryClient = new QueryClient();
      vi.spyOn(queryClient, 'cancelQueries').mockRejectedValueOnce(
        new Error('cache synchronization failed'),
      );

      await expect(synchronize(queryClient)).resolves.toBeUndefined();
    }
  });

  it('wires review write helpers after successful API responses', () => {
    const publishSource = readFileSync(
      new URL('../../app/(main)/publish/_components/PublishReviewClient.tsx', import.meta.url),
      'utf8',
    );
    const myReviewSource = readFileSync(
      new URL('../../app/(main)/profile/_components/MyReviewItem.tsx', import.meta.url),
      'utf8',
    );
    const myLikeSource = readFileSync(
      new URL('../../app/(main)/profile/_components/MyLikeItem.tsx', import.meta.url),
      'utf8',
    );
    const homeSource = readFileSync(
      new URL('../../app/(main)/_home/HomeReviewCard.tsx', import.meta.url),
      'utf8',
    );
    const detailSource = readFileSync(
      new URL('../../app/(main)/review/[id]/_components/useReviewDetail.ts', import.meta.url),
      'utf8',
    );

    const publishHelperCall = 'await syncReviewCachesAfterPublish(queryClient, String(shopId))';
    expect(publishSource.indexOf(publishHelperCall)).toBeGreaterThan(
      publishSource.indexOf('const result = await submitReview'),
    );
    expect(publishSource.split(publishHelperCall)).toHaveLength(2);
    expect(myReviewSource).toContain('await syncReviewCachesAfterDelete(queryClient, item.id)');
    expect(myLikeSource).toContain(
      'await syncReviewCachesAfterAcceptedUnlike(queryClient, item.id)',
    );
    expect(homeSource).toContain(
      'await syncReviewCachesAfterAuthoritativeVote(queryClient, item.id, result.data)',
    );
    expect(detailSource).toContain(
      'await syncReviewCachesAfterAuthoritativeVote(queryClient, reviewId, result.data)',
    );
    expect(detailSource).toContain('await syncReviewCachesAfterDelete(queryClient, reviewId)');
    expect(detailSource).toContain('void syncReviewCachesAfterEdit(queryClient, reviewId, newContent)');
  });
});
