import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@/libs/query/keys';
import type { AuthApiResult } from '@/types/auth';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewInteractionState,
} from '@/types/review-detail';
import { updateCommentLike } from './review-comment-state';
import * as reviewDetailHook from './useReviewDetail';

vi.mock('antd-mobile', () => ({
  ActionSheet: { show: vi.fn() },
  Toast: { show: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));
vi.mock('./useVoucherUpload', () => ({
  useVoucherUpload: () => ({
    handleFileChange: vi.fn(),
    handleTriggerReupload: vi.fn(),
    voucherInputRef: { current: null },
  }),
}));

const author = {
  id: 'user-1',
  name: '测试用户',
};

function comment(overrides: Partial<ReviewComment>): ReviewComment {
  return {
    id: 'comment-1',
    author,
    content: '评论内容',
    timeAgo: '刚刚',
    likes: 0,
    isLiked: false,
    ...overrides,
  };
}

function reviewDetail(overrides: Partial<ReviewDetailData> = {}): ReviewDetailData {
  return {
    id: '12',
    interactionState: 'none',
    verifiedStatus: 2,
    store: {
      id: '3',
      name: '测试店铺',
      coverUrl: '/cover.webp',
      verifiedInfo: '',
      rating: 4.5,
      pricePerPerson: 12,
      address: '测试地址',
      openHours: '',
    },
    author,
    timeAgo: '刚刚',
    isPublished: true,
    content: '测试评价内容',
    images: [],
    tags: [],
    subRatings: {
      taste: 4,
      value: 4,
      environment: 4,
      service: 4,
    },
    metrics: {
      likes: 4,
      commentsCount: 9,
    },
    comments: [],
    ...overrides,
  };
}

type ResolvePresentation = (options: {
  comments?: ReviewComment[];
  commentsTotal?: number;
  detail?: ReviewDetailData | null;
  detailState: 'error' | 'pending' | 'success';
  fallbackStatus: 'empty' | 'error' | 'loading' | 'normal';
  initialData?: ReviewDetailData;
  viewerResolved: boolean;
  viewerScope?: string;
}) => {
  data?: ReviewDetailData;
  status: 'empty' | 'error' | 'loading' | 'normal';
};

function getResolvePresentation(): ResolvePresentation {
  const resolver = Reflect.get(reviewDetailHook, 'resolveReviewDetailPresentation');
  expect(resolver).toBeTypeOf('function');
  return resolver as ResolvePresentation;
}

type RunReviewVoteCacheMutation = (options: {
  mutate: () => Promise<
    AuthApiResult<{ interactionState: ReviewInteractionState; likeCount: number }>
  >;
  queryClient: QueryClient;
  queryKey: ReturnType<typeof queryKeys.reviewDetail>;
}) => Promise<AuthApiResult<{ interactionState: ReviewInteractionState; likeCount: number }>>;

function getRunReviewVoteCacheMutation(): RunReviewVoteCacheMutation {
  const mutation = Reflect.get(reviewDetailHook, 'runReviewVoteCacheMutation');
  expect(mutation).toBeTypeOf('function');
  return mutation as RunReviewVoteCacheMutation;
}

describe('review detail presentation', () => {
  it('keeps loading before the viewer identity is resolved', () => {
    const resolvePresentation = getResolvePresentation();

    expect(
      resolvePresentation({
        detailState: 'success',
        fallbackStatus: 'normal',
        initialData: reviewDetail(),
        viewerResolved: false,
      }),
    ).toEqual({ status: 'loading' });
  });

  it('uses anonymous initial data after the guest viewer is confirmed', () => {
    const resolvePresentation = getResolvePresentation();
    const initialData = reviewDetail();

    expect(
      resolvePresentation({
        detailState: 'pending',
        fallbackStatus: 'normal',
        initialData,
        viewerResolved: true,
        viewerScope: 'guest',
      }),
    ).toEqual({ status: 'normal', data: initialData });
  });

  it('shows authenticated detail without waiting for comments', () => {
    const resolvePresentation = getResolvePresentation();
    const detail = reviewDetail({ interactionState: 'liked' });

    expect(
      resolvePresentation({
        detail,
        detailState: 'success',
        fallbackStatus: 'normal',
        viewerResolved: true,
        viewerScope: 'user:7',
      }),
    ).toEqual({ status: 'normal', data: detail });
  });
});

describe('runReviewVoteCacheMutation', () => {
  it('prevents an older detail request from overwriting the exact vote response', async () => {
    const runReviewVoteCacheMutation = getRunReviewVoteCacheMutation();
    const queryClient = new QueryClient();
    const queryKey = queryKeys.reviewDetail('12', 'user:7');
    const oldDetail = reviewDetail({ interactionState: 'none' });
    queryClient.setQueryData(queryKey, oldDetail);
    const oldRequestDeferred = Promise.withResolvers<ReviewDetailData>();
    const oldRequest = queryClient.fetchQuery({
      queryKey,
      queryFn: async () => {
        const result = await oldRequestDeferred.promise;
        return result;
      },
    });

    await Promise.resolve();
    const mutation = runReviewVoteCacheMutation({
      queryClient,
      queryKey,
      mutate: async () => {
        const result = await Promise.resolve({
          ok: true,
          data: { interactionState: 'liked', likeCount: 6 },
        } as const);
        return result;
      },
    });

    oldRequestDeferred.resolve(oldDetail);
    await oldRequest.catch(() => {});
    await mutation;

    expect(queryClient.getQueryData(queryKey)).toMatchObject({
      interactionState: 'liked',
      metrics: { likes: 6 },
    });
  });

  it('rolls back the optimistic vote when the request fails', async () => {
    const runReviewVoteCacheMutation = getRunReviewVoteCacheMutation();
    const queryClient = new QueryClient();
    const queryKey = queryKeys.reviewDetail('12', 'user:7');
    const initialData = reviewDetail({ interactionState: 'none' });
    queryClient.setQueryData(queryKey, initialData);

    const result = await runReviewVoteCacheMutation({
      queryClient,
      queryKey,
      mutate: async () => {
        const mutationResult = await Promise.resolve({
          ok: false,
          error: { code: 'network_error', message: '网络错误' },
        } as const);
        return mutationResult;
      },
    });

    expect(result).toMatchObject({ ok: false });
    expect(queryClient.getQueryData(queryKey)).toEqual(initialData);
  });
});

describe('updateCommentLike', () => {
  it('uses the backend liked state as the source of truth after a comment like request', () => {
    const comments = [comment({ isLiked: true, likes: 1 })];

    expect(updateCommentLike(comments, 'comment-1', true)[0]).toMatchObject({
      isLiked: true,
      likes: 1,
    });
    expect(updateCommentLike(comments, 'comment-1', false)[0]).toMatchObject({
      isLiked: false,
      likes: 0,
    });
  });

  it('updates nested replies and keeps the like count non-negative', () => {
    const comments = [
      comment({
        id: 'parent-1',
        replies: [comment({ id: 'reply-1', isLiked: false, likes: 0 })],
      }),
    ];

    const updated = updateCommentLike(comments, 'reply-1', false);

    expect(updated[0]?.replies?.[0]).toMatchObject({
      id: 'reply-1',
      isLiked: false,
      likes: 0,
    });
  });
});
