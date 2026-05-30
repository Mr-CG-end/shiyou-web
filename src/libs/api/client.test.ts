import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSession, restoreSession } from '@/libs/auth/session';
import { getBackendJson, putBackendJson } from './client';

vi.mock('@/libs/auth/session', () => ({
  getSession: vi.fn(),
  restoreSession: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const getSessionMock = vi.mocked(getSession);
const restoreSessionMock = vi.mocked(restoreSession);

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

beforeEach(() => {
  fetchMock.mockReset();
  getSessionMock.mockReset();
  restoreSessionMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('backend API client auth headers', () => {
  it('adds the current access token to backend GET requests', async () => {
    getSessionMock.mockReturnValue({
      token: 'access-token-1',
      accessTokenExpire: 900,
      issuedAt: 1,
    });
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: 3 }));

    await expect(getBackendJson<number>('/api/v1/notifications/unread')).resolves.toEqual({
      ok: true,
      data: { code: 200, message: '成功', data: 3 },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/notifications/unread'),
      {
        credentials: 'include',
        headers: { Authorization: 'Bearer access-token-1' },
        method: 'GET',
      },
    );
  });

  it('refreshes once and retries authenticated backend GET requests after auth expiry', async () => {
    getSessionMock.mockReturnValueOnce({
      token: 'expired-token',
      accessTokenExpire: 900,
      issuedAt: 1,
    });
    restoreSessionMock.mockResolvedValueOnce({
      token: 'fresh-token',
      accessTokenExpire: 900,
      issuedAt: 2,
    });
    fetchMock
      .mockResolvedValueOnce(backendResponse({ code: 10_002, message: '登录身份无效', data: null }))
      .mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: 7 }));

    await expect(getBackendJson<number>('/api/v1/notifications/unread')).resolves.toEqual({
      ok: true,
      data: { code: 200, message: '成功', data: 7 },
    });

    expect(restoreSessionMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('/api/v1/notifications/unread'),
      {
        credentials: 'include',
        headers: { Authorization: 'Bearer expired-token' },
        method: 'GET',
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/api/v1/notifications/unread'),
      {
        credentials: 'include',
        headers: { Authorization: 'Bearer fresh-token' },
        method: 'GET',
      },
    );
  });

  it('sends JSON PUT requests with the current access token', async () => {
    getSessionMock.mockReturnValue({
      token: 'access-token-1',
      accessTokenExpire: 900,
      issuedAt: 1,
    });
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: 0 }));

    await expect(
      putBackendJson<number>('/api/v1/notifications/8', { is_read: true }),
    ).resolves.toEqual({
      ok: true,
      data: { code: 200, message: '成功', data: 0 },
    });

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/v1/notifications/8'), {
      body: JSON.stringify({ is_read: true }),
      credentials: 'include',
      headers: {
        Authorization: 'Bearer access-token-1',
        'Content-Type': 'application/json',
      },
      method: 'PUT',
    });
  });
});
