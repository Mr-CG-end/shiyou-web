import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Env } from '@/libs/Env';
import { GET } from './route';

const fetchMock = vi.fn<typeof fetch>();

function makeContext(path: string[]): { params: Promise<{ path: string[] }> } {
  return { params: Promise.resolve({ path }) };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('backend proxy route', () => {
  it('proxies GET requests to the configured backend and preserves the query string', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json(
        {
          code: 200,
          message: '成功',
          data: { list: [] },
        },
        {
          headers: {
            'content-type': 'application/json',
            'x-internal-debug': 'hidden',
          },
        },
      ),
    );

    const response = await GET(
      new Request('http://localhost/api/backend/api/v1/reviews/?page=1&size=20', {
        method: 'GET',
        headers: { cookie: 'access_token=test' },
      }),
      makeContext(['api', 'v1', 'reviews']),
    );

    const target = fetchMock.mock.calls[0]?.[0];
    const init = fetchMock.mock.calls[0]?.[1];
    expect(target).toBeInstanceOf(URL);
    if (!(target instanceof URL)) {
      throw new Error('expected proxied target to be a URL');
    }
    if (!Env.NEXT_PUBLIC_API_BASE_URL) {
      throw new Error('test requires NEXT_PUBLIC_API_BASE_URL');
    }
    const expectedUrl = new URL('/api/v1/reviews/?page=1&size=20', Env.NEXT_PUBLIC_API_BASE_URL);
    expect(target.href).toBe(expectedUrl.href);
    expect(init).toMatchObject({
      method: 'GET',
      cache: 'no-store',
    });
    expect(init?.body).toBeUndefined();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-internal-debug')).toBeNull();
  });
});
