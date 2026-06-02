import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getReviewRankings } from './rankings';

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

describe('getReviewRankings', () => {
  it('maps review rankings when an item omits commentCount', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          rankingInfo: {
            rankingKey: 'review_hot_all',
            rankingName: '帖子-全站热门评价',
            rankingType: 1,
            reviewSubType: 1,
            reviewSubTypeName: '全站热门评价',
            calculatedAt: '2026-06-02 17:52:21',
          },
          filterInfo: {
            reviewSubType: 1,
            reviewSubTypeName: '全站热门评价',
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
              likeCount: 2,
              viewCount: 696,
            },
          ],
        },
      }),
    );

    const result = await getReviewRankings({ reviewSubType: 1, size: 3 });

    expect(Object.fromEntries(requestUrlAt().searchParams)).toEqual({
      page: '1',
      reviewSubType: '1',
      size: '3',
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            id: '5',
            comments: 0,
            likes: 2,
            storeName: '工学部清真食堂',
            views: 696,
          },
        ],
      },
    });
  });
});
