import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getNearestSchool, getSchools } from './school';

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

function requestMethodAt(callIndex = 0): string | undefined {
  return fetchMock.mock.calls[callIndex]?.[1]?.method;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('school API adapter', () => {
  it('gets the nearest school with query params instead of a GET body', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: {
          schoolId: 4,
          name: '河南医药大学',
          campusName: '主校区',
          distance: 308.325_460_475_152_5,
          inPolygon: false,
        },
      }),
    );

    const result = await getNearestSchool({ lng: 113.932_537, lat: 35.29 });

    const requestUrl = requestUrlAt();
    expect(requestMethodAt()).toBe('GET');
    expect(requestUrl.pathname).toBe('/api/v1/school/nearest');
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      lng: '113.932537',
      lat: '35.29',
      radius: '5000',
    });
    expect(fetchMock.mock.calls[0]?.[1]).not.toHaveProperty('body');
    expect(result).toEqual({
      ok: true,
      data: {
        schoolId: 4,
        name: '河南医药大学',
        campusName: '主校区',
        distance: 308.325_460_475_152_5,
        inPolygon: false,
      },
    });
  });

  it('maps business errors from the nearest school endpoint without throwing', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 3001,
        message: '学校不存在',
        data: null,
      }),
    );

    await expect(getNearestSchool({ lng: 113.932_537, lat: 35.29 })).resolves.toEqual({
      ok: false,
      error: { code: 'unknown', message: '学校不存在' },
    });
  });

  it('maps enabled schools to id and name options', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: 'success',
        data: [
          { id: 1, name: '河南师范大学' },
          { id: 2, name: '新乡学院' },
        ],
      }),
    );

    const result = await getSchools();

    expect(requestUrlAt().pathname).toBe('/api/v1/web/schools');
    expect(result).toEqual({
      ok: true,
      data: [
        { id: 1, name: '河南师范大学' },
        { id: 2, name: '新乡学院' },
      ],
    });
  });
});
