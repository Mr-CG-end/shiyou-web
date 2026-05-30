import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackendJson } from './client';
import { getStoreDetail } from './store-detail';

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
        scopeLabel: '校外',
      },
    });
  });
});
