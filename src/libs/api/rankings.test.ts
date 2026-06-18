import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getReviewRankings, getShopRankings } from './rankings';

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('getShopRankings', () => {
  it('sends the explicit school id', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          rankingInfo: {
            rankingKey: 'shop_score',
            rankingName: '学校店铺评分榜',
            rankingType: 2,
            schoolId: 4,
            periodType: '30d',
            calculatedAt: '',
          },
          filterInfo: {
            schoolId: 4,
            periodType: '30d',
            periodTypeName: '近30天',
          },
          pageInfo: {
            offset: 0,
            limit: 10,
            total: 0,
            visibleTotal: 0,
            maxVisible: 50,
            hasMore: false,
          },
          list: [
            {
              rank: 1,
              score: 4.98,
              targetId: 3,
              targetName: '测试榜单店铺',
              coverImage: '',
              isVerified: true,
              addressText: '测试地址',
              avgScore: 4.98,
              perCapitaText: '35/人',
              reviewCount: 380,
            },
          ],
        },
      }),
    );

    const result = await getShopRankings({ periodType: '30d', schoolId: 4 });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      page: '1',
      periodType: '30d',
      schoolId: '4',
      size: '10',
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        filterInfo: {
          periodType: '30d',
          schoolId: 4,
        },
        items: [
          {
            id: '3',
            ratingScore: 4.98,
          },
        ],
      },
    });
  });

  it('sends the current school id for the all-period ranking', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          rankingInfo: {
            rankingKey: 'shop_score',
            rankingName: '学校店铺评分榜',
            rankingType: 2,
            schoolId: 4,
            periodType: 'all',
            calculatedAt: '',
          },
          filterInfo: {
            schoolId: 4,
            periodType: 'all',
            periodTypeName: '全量累计',
          },
          pageInfo: {
            offset: 0,
            limit: 10,
            total: 0,
            visibleTotal: 0,
            maxVisible: 50,
            hasMore: false,
          },
          list: [],
        },
      }),
    );

    const result = await getShopRankings({ periodType: 'all', schoolId: 4 });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      page: '1',
      periodType: 'all',
      schoolId: '4',
      size: '10',
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        filterInfo: {
          periodType: 'all',
          schoolId: 4,
        },
      },
    });
  });

  it('does not send a request without a valid school id', async () => {
    const result = await getShopRankings({
      periodType: '30d',
      schoolId: 0,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: false });
  });
});

describe('getReviewRankings', () => {
  it('maps review rankings when an item omits interaction counts', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          rankingInfo: {
            rankingKey: 'review_hot',
            rankingName: '学校评价热度榜',
            rankingType: 1,
            schoolId: 4,
            periodType: '7d',
            calculatedAt: '',
          },
          filterInfo: {
            schoolId: 4,
            periodType: '7d',
            periodTypeName: '近7天',
          },
          pageInfo: {
            offset: 0,
            limit: 3,
            total: 8,
            visibleTotal: 8,
            maxVisible: 50,
            hasMore: true,
          },
          list: [
            {
              rank: 3,
              score: 44.74,
              targetId: 5,
              targetName: '工学部清真食堂',
              coverImage: 'http://img/review.webp',
              authorName: '用户8f9f42',
              publishTimeText: '05-30 16:00',
              isVerified: true,
              contentExcerpt: '工学部清真食堂的拉面真的太好吃了',
              viewCount: 696,
            },
          ],
        },
      }),
    );

    const result = await getReviewRankings({ periodType: '7d', schoolId: 4, size: 3 });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      page: '1',
      periodType: '7d',
      schoolId: '4',
      size: '3',
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            id: '5',
            comments: 0,
            likes: 0,
            storeName: '工学部清真食堂',
            views: 696,
          },
        ],
      },
    });
  });

  it('does not send a request without a valid school id', async () => {
    const result = await getReviewRankings({
      periodType: '30d',
      schoolId: 0,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: false });
  });
});
