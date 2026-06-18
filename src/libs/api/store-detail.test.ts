import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackendJson } from './client';
import { getStoreDetail, getStoreReviews } from './store-detail';

vi.mock('./client', () => ({
  getBackendJson: vi.fn(),
}));

const getBackendJsonMock = vi.mocked(getBackendJson);

beforeEach(() => {
  getBackendJsonMock.mockReset();
});

describe('getStoreDetail', () => {
  it('accepts off-campus shops whose internalShopType is null', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          address: '武汉大学南门',
          avgPrice: 22,
          avgScore: 4.78,
          businessHours: '',
          categories: ['奶茶·果茶', '咖啡·烘焙'],
          confirmStatus: 1,
          effectiveReviewCount: 567,
          hotIndex7d: 0,
          id: 6,
          images: null,
          internalShopType: null,
          locationNote: '武汉大学南门左侧',
          name: '校门口奶茶店',
          schoolId: null,
          shopScope: 2,
          status: 1,
        },
      },
    });

    await expect(getStoreDetail('6')).resolves.toMatchObject({
      ok: true,
      data: {
        id: '6',
        name: '校门口奶茶店',
        primaryImageUrl: '/assets/defaults/default-store-cover.webp',
        scopeLabel: '校外',
      },
    });
  });
});

describe('getStoreReviews', () => {
  it('maps the backend user avatar into the store review card author avatar', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 3,
              user: {
                id: 7,
                nickname: 'tttty',
                avatar: 'https://192.168.10.7:9000/users-avatar/avatars/7/a.png',
              },
              shop: null,
              content: '奶茶很好喝',
              overall_score: 4.8,
              avg_price: 20,
              images: [],
              cover_image: null,
              tags: [],
              verified_status: 2,
              like_count: 190,
              comment_count: 34,
              created_at: '4天前',
              user_reaction: null,
            },
          ],
          total: 1,
          page: 1,
          size: 10,
          total_page: 1,
        },
      },
    });

    await expect(getStoreReviews('1', { page: 1, size: 10 })).resolves.toMatchObject({
      ok: true,
      data: {
        list: [
          {
            authorAvatarUrl: 'https://192.168.10.7:9000/users-avatar/avatars/7/a.png',
            authorName: 'tttty',
          },
        ],
      },
    });
  });

  it('maps display_url review images from the real shop review response', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 3,
              user: { id: 7, nickname: 'tttty', avatar: '' },
              shop: null,
              content: '奶茶很好喝',
              overall_score: 4.8,
              avg_price: 20,
              images: [
                { id: 2, display_url: 'http://img/b.webp', sort_order: 2 },
                { id: 1, display_url: 'http://img/a.webp', sort_order: 1 },
              ],
              cover_image: 'http://img/a.webp',
              tags: [],
              verified_status: 2,
              like_count: 190,
              comment_count: 34,
              created_at: '4天前',
              user_reaction: null,
            },
          ],
          total: 1,
          page: 1,
          size: 10,
          total_page: 1,
        },
      },
    });

    await expect(getStoreReviews('1', { page: 1, size: 10 })).resolves.toMatchObject({
      ok: true,
      data: {
        list: [
          {
            images: ['http://img/a.webp', 'http://img/b.webp'],
            imagesTotalCount: 2,
          },
        ],
      },
    });
  });

  it('keeps the existing fallback when the backend user or avatar is empty', async () => {
    getBackendJsonMock.mockResolvedValueOnce({
      ok: true,
      data: {
        code: 200,
        message: '成功',
        data: {
          list: [
            {
              id: 3,
              user: { id: 7, nickname: 'tttty', avatar: '' },
              shop: null,
              content: '奶茶很好喝',
              overall_score: 4.8,
              avg_price: 20,
              images: [],
              cover_image: null,
              tags: [],
              verified_status: 2,
              like_count: 190,
              comment_count: 34,
              created_at: '4天前',
              user_reaction: null,
            },
            {
              id: 4,
              user: null,
              shop: null,
              content: '匿名评论',
              overall_score: 4,
              avg_price: 18,
              images: [],
              cover_image: null,
              tags: [],
              verified_status: 2,
              like_count: 1,
              comment_count: 0,
              created_at: '3天前',
              user_reaction: null,
            },
          ],
          total: 2,
          page: 1,
          size: 10,
          total_page: 1,
        },
      },
    });

    const result = await getStoreReviews('1', { page: 1, size: 10 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.list[0]).toMatchObject({ authorName: 'tttty' });
    expect(result.data.list[0]).not.toHaveProperty('authorAvatarUrl');
    expect(result.data.list[1]).toMatchObject({ authorName: '已注销用户' });
    expect(result.data.list[1]).not.toHaveProperty('authorAvatarUrl');
  });
});
