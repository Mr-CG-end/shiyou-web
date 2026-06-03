import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DELETE, GET, PUT, POST } from './route';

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

  it('proxies standard JSON POST requests with their text body', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ code: 200, message: '成功', data: { token: 'new-token' } }),
    );

    await POST(
      new Request('http://localhost/api/backend/api/v1/auth/refresh', {
        body: JSON.stringify({}),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      }),
      { params: Promise.resolve({ path: ['api', 'v1', 'auth', 'refresh'] }) },
    );

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = expectHeaders(init?.headers);
    expect(init).toMatchObject({ method: 'POST' });
    expect(init?.body).toBe(JSON.stringify({}));
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('proxies DELETE requests with auth headers and no body', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: 200, message: '成功', data: null }));

    await DELETE(
      new Request('http://localhost/api/backend/api/v1/review/review-comment/9', {
        headers: { Authorization: 'Bearer access-token-1' },
        method: 'DELETE',
      }),
      { params: Promise.resolve({ path: ['api', 'v1', 'review', 'review-comment', '9'] }) },
    );

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = expectHeaders(init?.headers);
    expect(init).toMatchObject({ method: 'DELETE' });
    expect(init?.body).toBeUndefined();
    expect(headers.get('authorization')).toBe('Bearer access-token-1');
  });

  it('proxies multipart/form-data POST requests with their arrayBuffer body', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ code: 200, message: '成功', data: { url: 'img-url' } }),
    );

    const boundary = '----WebKitFormBoundarytest';
    const bodyContent = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="test.png"\r\nContent-Type: image/png\r\n\r\ndata\r\n--${boundary}--`;

    await POST(
      new Request('http://localhost/api/backend/api/v1/reviews/image', {
        body: bodyContent,
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        method: 'POST',
      }),
      { params: Promise.resolve({ path: ['api', 'v1', 'reviews', 'image'] }) },
    );

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = expectHeaders(init?.headers);
    expect(init).toMatchObject({ method: 'POST' });
    expect(init?.body).toBeInstanceOf(ArrayBuffer);
    expect(headers.get('content-type')).toContain('multipart/form-data');
  });
});
