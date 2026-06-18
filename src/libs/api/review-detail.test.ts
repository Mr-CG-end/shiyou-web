import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackendJson, postBackendJson, putBackendJson } from './client';
import {
  getReviewComments,
  getReviewDetail,
  publishComment,
  publishReply,
  toggleReviewLikeAccepted,
  voteReview,
  updateReview,
} from './review-detail';

vi.mock('./client', () => ({
  deleteBackendJson: vi.fn(),
  getBackendJson: vi.fn(),
  postBackendJson: vi.fn(),
  putBackendJson: vi.fn(),
}));

const getBackendJsonMock = vi.mocked(getBackendJson);
const postBackendJsonMock = vi.mocked(postBackendJson);
const putBackendJsonMock = vi.mocked(putBackendJson);

function makeDetailPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    user: {
      id: 9,
      nickname: '小熊软糖',
      avatar: 'https://192.168.10.7:9000/users-avatar/avatars/9/a.png',
    },
    shop: {
      id: 1,
      name: '学苑食堂一楼',
      address: '信息学部学苑食堂',
      cover_image: 'http://img/shop-cover.webp',
    },
    content: '包子皮薄馅大',
    cover_image: 'http://img/cover.webp',
    images: [
      {
        id: 2,
        original_url: 'http://img/original-b.webp',
        display_url: 'http://img/b.webp',
        sort_order: 2,
      },
      {
        id: 1,
        original_url: 'http://img/original-a.webp',
        display_url: 'http://img/a.webp',
        sort_order: 1,
      },
    ],
    tags: [
      { id: 1, name: '香辣过瘾' },
      { id: 2, name: '清淡健康' },
    ],
    overall_score: 4.5,
    taste_score: 4.8,
    price_score: 4.5,
    environment_score: 4.2,
    service_score: 4,
    avg_price: 12,
    verified_status: 2,
    like_count: 46,
    comment_count: 9,
    created_at: '1天前',
    user_reaction: null,
    ...overrides,
  };
}

beforeEach(() => {
  getBackendJsonMock.mockReset();
  postBackendJsonMock.mockReset();
  putBackendJsonMock.mockReset();
});

describe('getReviewDetail', () => {
  it('maps backend detail into ReviewDetailData with sorted images and tag names', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: makeDetailPayload() },
    });

    await expect(getReviewDetail('1')).resolves.toEqual({
      ok: true,
      data: {
        id: '1',
        interactionState: 'none',
        verifiedStatus: 2,
        store: {
          id: '1',
          name: '学苑食堂一楼',
          coverUrl: 'http://img/shop-cover.webp',
          verifiedInfo: '',
          rating: 4.5,
          pricePerPerson: 12,
          address: '信息学部学苑食堂',
          openHours: '',
        },
        author: {
          id: '9',
          name: '小熊软糖',
          avatarUrl: 'https://192.168.10.7:9000/users-avatar/avatars/9/a.png',
        },
        timeAgo: '1天前',
        isPublished: true,
        content: '包子皮薄馅大',
        images: [
          {
            displayUrl: 'http://img/a.webp',
            originalUrl: 'http://img/original-a.webp',
          },
          {
            displayUrl: 'http://img/b.webp',
            originalUrl: 'http://img/original-b.webp',
          },
        ],
        tags: ['香辣过瘾', '清淡健康'],
        subRatings: { taste: 4.8, value: 4.5, environment: 4.2, service: 4 },
        metrics: { likes: 46, commentsCount: 9 },
        comments: [],
      },
    });
  });

  it('anonymizes a null user and uses the default store cover when needed', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: makeDetailPayload({ user: null, shop: { id: 1, name: '学苑食堂', address: '地址' } }),
      },
    });

    const result = await getReviewDetail('1');

    expect(result).toMatchObject({
      ok: true,
      data: {
        author: { id: '', name: '已注销用户' },
        store: { coverUrl: '/assets/defaults/default-store-cover.webp' },
      },
    });
    if (result.ok && result.data) {
      expect(result.data.author).not.toHaveProperty('avatarUrl');
    }
  });

  it('falls back to cover_image when images is missing', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: makeDetailPayload({ images: undefined, cover_image: 'http://img/only.webp' }),
      },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: {
        images: [{ displayUrl: 'http://img/only.webp', originalUrl: 'http://img/only.webp' }],
        store: { coverUrl: 'http://img/shop-cover.webp' },
      },
    });
  });

  it('uses the shop cover for the store card when the review cover is missing', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: makeDetailPayload({ cover_image: undefined }),
      },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { store: { coverUrl: 'http://img/shop-cover.webp' } },
    });
  });

  it('uses the default store cover when no review image exists', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: makeDetailPayload({
          cover_image: undefined,
          images: [],
          shop: { id: 1, name: '学苑食堂一楼', address: '信息学部学苑食堂' },
        }),
      },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: {
        images: [],
        store: { coverUrl: '/assets/defaults/default-store-cover.webp' },
      },
    });
  });

  it('maps liked user_reaction into interactionState liked', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: makeDetailPayload({ user_reaction: 1 }) },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { interactionState: 'liked' },
    });
  });

  it('returns data null when the review is not found', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: null },
    });

    await expect(getReviewDetail('1')).resolves.toEqual({ ok: true, data: null });
  });

  it('returns a backend error when code is not 200', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 400, message: '评价ID不合法', data: null },
    });

    await expect(getReviewDetail('abc')).resolves.toEqual({
      ok: false,
      error: { code: 'unknown', message: '评价ID不合法' },
    });
  });

  it('returns an unknown error when the payload shape is invalid', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: { id: 1 } },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({ ok: false });
  });

  it('returns a format error when user_reaction is missing', async () => {
    const { user_reaction: _userReaction, ...payload } = makeDetailPayload();
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: payload },
    });

    await expect(getReviewDetail('1')).resolves.toEqual({
      ok: false,
      error: { code: 'network_error', message: '服务返回格式异常，请稍后重试' },
    });
  });

  it('accepts null, like, and dislike user_reaction values', async () => {
    for (const userReaction of [null, 1, 2] as const) {
      getBackendJsonMock.mockResolvedValueOnce({
        ok: true,
        data: {
          code: 200,
          message: '成功',
          data: makeDetailPayload({ user_reaction: userReaction }),
        },
      });
    }

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { interactionState: 'none' },
    });
    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { interactionState: 'liked' },
    });
    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { interactionState: 'none' },
    });
  });
});

describe('getReviewComments', () => {
  it('maps backend comments into ReviewComment list', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 1,
              user: {
                id: 15,
                nickname: '用户',
                avatar: 'https://192.168.10.7:9000/users-avatar/avatars/15/a.png',
              },
              content: '评论内容',
              like_count: 3,
              is_liked: true,
              created_at: '15小时前',
            },
          ],
          total: 1,
          page: 1,
          size: 20,
          total_page: 1,
        },
      },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: true,
      data: {
        comments: [
          {
            id: '1',
            author: {
              id: '15',
              name: '用户',
              avatarUrl: 'https://192.168.10.7:9000/users-avatar/avatars/15/a.png',
            },
            content: '评论内容',
            timeAgo: '15小时前',
            likes: 3,
            isLiked: true,
          },
        ],
        pagination: { hasMore: false, page: 1, pageSize: 20, total: 1 },
        total: 1,
      },
    });
  });

  it('maps nested replies and reply_to into two-level comments', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 2,
              user: {
                id: 1,
                nickname: '用户小明',
                avatar: 'https://192.168.10.7:9000/users-avatar/avatars/1/a.png',
              },
              content: '好吃！',
              like_count: 2,
              is_liked: false,
              created_at: '13天前',
              replies: [
                {
                  id: 3,
                  user: {
                    id: 1,
                    nickname: '用户小明',
                    avatar: 'https://192.168.10.7:9000/users-avatar/avatars/1/reply.png',
                  },
                  content: '真的吗？',
                  like_count: 1,
                  is_liked: false,
                  reply_to: { id: 1, nickname: '用户小明' },
                  created_at: '13天前',
                },
              ],
            },
            {
              id: 4,
              user: { id: 1, nickname: '用户小明' },
              content: '好吃！',
              like_count: 0,
              is_liked: false,
              created_at: '11天前',
            },
          ],
          total: 2,
          page: 1,
          size: 20,
          total_page: 1,
        },
      },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: true,
      data: {
        comments: [
          {
            id: '2',
            author: {
              id: '1',
              name: '用户小明',
              avatarUrl: 'https://192.168.10.7:9000/users-avatar/avatars/1/a.png',
            },
            content: '好吃！',
            timeAgo: '13天前',
            likes: 2,
            isLiked: false,
            replies: [
              {
                id: '3',
                author: {
                  id: '1',
                  name: '用户小明',
                  avatarUrl: 'https://192.168.10.7:9000/users-avatar/avatars/1/reply.png',
                },
                content: '真的吗？',
                timeAgo: '13天前',
                likes: 1,
                isLiked: false,
                replyTo: '用户小明',
              },
            ],
          },
          {
            id: '4',
            author: { id: '1', name: '用户小明' },
            content: '好吃！',
            timeAgo: '11天前',
            likes: 0,
            isLiked: false,
          },
        ],
        pagination: { hasMore: false, page: 1, pageSize: 20, total: 2 },
        total: 2,
      },
    });
  });

  it('treats data.list as first-level comments and total as the first-level count', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: { list: [], total: 0, page: 1, size: 20, total_page: 1 },
      },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: true,
      data: {
        comments: [],
        pagination: { hasMore: false, page: 1, pageSize: 20, total: 0 },
        total: 0,
      },
    });
  });

  it('sends comment pagination parameters and maps whether more comments exist', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: { list: [], total: 25, page: 2, size: 10, total_page: 3 },
      },
    });

    await expect(getReviewComments('1', { page: 2, size: 10 })).resolves.toMatchObject({
      ok: true,
      data: {
        pagination: { hasMore: true, page: 2, pageSize: 10, total: 25 },
      },
    });
    expect(getBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/1/comments?page=2&size=10');
  });

  it('returns a backend error when code is not 200', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 401, message: '未登录', data: null },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: false,
      error: { code: 'unknown', message: '未登录' },
    });
  });
});

describe('voteReview', () => {
  it('uses the vote response for the viewer interaction state and counters', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          like_count: 2,
          user_reaction: 1,
        },
      },
    });

    await expect(voteReview('5', 'like')).resolves.toEqual({
      ok: true,
      data: { interactionState: 'liked', likeCount: 2 },
    });
    expect(postBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/5/like', {});
  });

  it('returns a format error when the vote response omits user_reaction', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          like_count: 2,
        },
      },
    });

    await expect(voteReview('5', 'like')).resolves.toEqual({
      ok: false,
      error: { code: 'network_error', message: '服务返回格式异常，请稍后重试' },
    });
  });
});

describe('toggleReviewLikeAccepted', () => {
  it('treats a backend code 200 response as accepted even when vote counters are absent', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: null },
    });

    await expect(toggleReviewLikeAccepted('9050')).resolves.toEqual({
      ok: true,
      data: true,
    });
    expect(postBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/9050/like', {});
  });
});

describe('publishComment / publishReply', () => {
  it('maps the backend write response shape for a new first-level comment', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          id: 15,
          review_id: 1,
          user_id: 3,
          parent_id: 0,
          root_id: 0,
          reply_user_id: 0,
          content: '接口联调验证评论发布',
          like_count: 0,
          status: 0,
          created_at: '2026-06-03T08:39:01.338+08:00',
          updated_at: '2026-06-03T08:39:01.338+08:00',
          User: {
            ID: 0,
            Nickname: '',
            Avatar: '',
          },
          ReplyUser: null,
        },
      },
    });

    await expect(publishComment('1', '接口联调验证评论发布')).resolves.toEqual({
      ok: true,
      data: {
        id: '15',
        author: { id: '3', name: '我', tag: '同校食友' },
        content: '接口联调验证评论发布',
        timeAgo: '刚刚',
        likes: 0,
        isLiked: false,
      },
    });
    expect(postBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/1/comment', {
      content: '接口联调验证评论发布',
    });
  });

  it('maps the backend write response shape for a new reply', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          id: 16,
          review_id: 1,
          user_id: 3,
          parent_id: 1,
          root_id: 1,
          reply_user_id: 15,
          content: '接口联调验证回复发布',
          like_count: 0,
          status: 0,
          created_at: '2026-06-03T08:39:53.116+08:00',
          updated_at: '2026-06-03T08:39:53.116+08:00',
          User: {
            ID: 0,
            Nickname: '',
            Avatar: '',
          },
          ReplyUser: null,
        },
      },
    });

    await expect(publishReply('1', '接口联调验证回复发布')).resolves.toEqual({
      ok: true,
      data: {
        id: '16',
        author: { id: '3', name: '我', tag: '同校食友' },
        content: '接口联调验证回复发布',
        timeAgo: '刚刚',
        likes: 0,
        isLiked: false,
      },
    });
    expect(postBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/review-comment/1/reply', {
      content: '接口联调验证回复发布',
    });
  });
});

describe('updateReview', () => {
  it('sends PUT request to update content and returns void result on success', async () => {
    putBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: null },
    });

    await expect(updateReview('1', { content: '新修改的评价内容' })).resolves.toEqual({
      ok: true,
      data: undefined,
    });

    expect(putBackendJsonMock).toHaveBeenCalledWith('/api/v1/reviews/1', {
      content: '新修改的评价内容',
    });
  });

  it('sends PUT request to update voucherUrl and returns void result on success', async () => {
    putBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: null },
    });

    await expect(updateReview('1', { voucherUrl: 'http://voucher/url.png' })).resolves.toEqual({
      ok: true,
      data: undefined,
    });

    expect(putBackendJsonMock).toHaveBeenCalledWith('/api/v1/reviews/1', {
      voucher_url: 'http://voucher/url.png',
    });
  });
});
