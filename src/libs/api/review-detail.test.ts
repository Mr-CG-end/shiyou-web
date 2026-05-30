import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackendJson, postBackendJson } from './client';
import { getReviewComments, getReviewDetail, voteReview } from './review-detail';

vi.mock('./client', () => ({
  getBackendJson: vi.fn(),
  postBackendJson: vi.fn(),
}));

const getBackendJsonMock = vi.mocked(getBackendJson);
const postBackendJsonMock = vi.mocked(postBackendJson);

const DEFAULT_STORE_THUMB = '/assets/mock/mobile-home/stores/store-retao-canteen.webp';

function makeDetailPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    user: { id: 9, nickname: '小熊软糖' },
    shop: { id: 1, name: '学苑食堂一楼', category: '风味档口', address: '信息学部学苑食堂' },
    content: '包子皮薄馅大',
    cover_image: 'http://img/cover.webp',
    images: [
      { id: 2, url: 'http://img/b.webp', sort_order: 2 },
      { id: 1, url: 'http://img/a.webp', sort_order: 1 },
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
    dislike_count: 2,
    comment_count: 9,
    created_at: '1天前',
    user_reaction: null,
    ...overrides,
  };
}

beforeEach(() => {
  getBackendJsonMock.mockReset();
  postBackendJsonMock.mockReset();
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
        store: {
          id: '1',
          name: '学苑食堂一楼',
          coverUrl: 'http://img/cover.webp',
          category: '风味档口',
          verifiedInfo: '',
          rating: 4.5,
          pricePerPerson: 12,
          address: '信息学部学苑食堂',
          openHours: '',
        },
        author: { id: '9', name: '小熊软糖' },
        timeAgo: '1天前',
        isPublished: true,
        content: '包子皮薄馅大',
        images: ['http://img/a.webp', 'http://img/b.webp'],
        tags: ['香辣过瘾', '清淡健康'],
        subRatings: { taste: 4.8, value: 4.5, environment: 4.2, service: 4 },
        metrics: { likes: 46, dislikes: 2, commentsCount: 9 },
        comments: [],
      },
    });
  });

  it('anonymizes a null user and degrades a missing category', async () => {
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
      data: { author: { id: '', name: '已注销用户' }, store: { category: '' } },
    });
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
        images: ['http://img/only.webp'],
        store: { coverUrl: 'http://img/only.webp' },
      },
    });
  });

  it('uses the first review image for the store card cover when cover_image is missing', async () => {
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
      data: { store: { coverUrl: 'http://img/a.webp' } },
    });
  });

  it('keeps the default store card cover when no review image exists', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: makeDetailPayload({ cover_image: undefined, images: [] }),
      },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { images: [], store: { coverUrl: DEFAULT_STORE_THUMB } },
    });
  });

  it.each([
    [1, 'liked'],
    [2, 'disliked'],
  ])('maps user_reaction %s into interactionState %s', async (reaction, expected) => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: makeDetailPayload({ user_reaction: reaction }) },
    });

    await expect(getReviewDetail('1')).resolves.toMatchObject({
      ok: true,
      data: { interactionState: expected },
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
});

describe('getReviewComments', () => {
  it('maps backend comments into ReviewComment list', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          comments: [
            {
              id: 1,
              user: { id: 15, nickname: '用户' },
              content: '评论内容',
              like_count: 3,
              is_liked: true,
              created_at: '15小时前',
            },
          ],
        },
      },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: true,
      data: [
        {
          id: '1',
          author: { id: '15', name: '用户' },
          content: '评论内容',
          timeAgo: '15小时前',
          likes: 3,
          isLiked: true,
        },
      ],
    });
  });

  it('maps nested replies and reply_to into two-level comments', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          comments: [
            {
              id: 2,
              user: { id: 1, nickname: '用户小明' },
              content: '好吃！',
              like_count: 2,
              is_liked: false,
              created_at: '13天前',
              replies: [
                {
                  id: 3,
                  user: { id: 1, nickname: '用户小明' },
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
        },
      },
    });

    await expect(getReviewComments('1')).resolves.toEqual({
      ok: true,
      data: [
        {
          id: '2',
          author: { id: '1', name: '用户小明' },
          content: '好吃！',
          timeAgo: '13天前',
          likes: 2,
          isLiked: false,
          replies: [
            {
              id: '3',
              author: { id: '1', name: '用户小明' },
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
    });
  });

  it('treats data.comments null as an empty list', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: { code: 200, message: '成功', data: { comments: null } },
    });

    await expect(getReviewComments('1')).resolves.toEqual({ ok: true, data: [] });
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
  it('uses the vote response only for the viewer interaction state', async () => {
    postBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          like_count: 2,
          dislike_count: 0,
          user_reaction: 1,
        },
      },
    });

    await expect(voteReview('5', 'like')).resolves.toEqual({
      ok: true,
      data: { interactionState: 'liked' },
    });
    expect(postBackendJsonMock).toHaveBeenCalledWith('/api/v1/review/5/like', {});
  });
});
