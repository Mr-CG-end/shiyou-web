import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, PUT } from './route';

vi.mock('@/libs/Env', () => ({
  Env: {
    NEXT_PUBLIC_API_BASE_URL: 'http://backend.test',
  },
}));

const fetchMock = vi.fn<typeof fetch>();

function expectHeaders(value: RequestInit['headers'] | undefined): Headers {
  expect(value).toBeInstanceOf(Headers);
  if (!(value instanceof Headers)) {
    throw new Error('Expected fetch init headers to be Headers');
  }
  return value;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('backend proxy route', () => {
  it('forwards authorization headers to the backend', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: 200, message: '成功', data: 1 }));

    await GET(
      new Request('http://localhost/api/backend/api/v1/notifications/unread', {
        headers: { Authorization: 'Bearer access-token-1' },
      }),
      { params: Promise.resolve({ path: ['api', 'v1', 'notifications', 'unread'] }) },
    );

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = expectHeaders(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer access-token-1');
  });

  it('proxies PUT requests with their JSON body', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: 200, message: '成功', data: 0 }));

    await PUT(
      new Request('http://localhost/api/backend/api/v1/notifications/8', {
        body: JSON.stringify({ is_read: true }),
        headers: {
          Authorization: 'Bearer access-token-1',
          'Content-Type': 'application/json',
        },
        method: 'PUT',
      }),
      { params: Promise.resolve({ path: ['api', 'v1', 'notifications', '8'] }) },
    );

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = expectHeaders(init?.headers);
    expect(init).toMatchObject({ method: 'PUT' });
    expect(init?.body).toBe(JSON.stringify({ is_read: true }));
    expect(headers.get('authorization')).toBe('Bearer access-token-1');
    expect(headers.get('content-type')).toBe('application/json');
  });
});
