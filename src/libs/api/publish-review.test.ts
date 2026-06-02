import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadReviewImage } from './publish-review';

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function sampleImage(): File {
  return new File([new Uint8Array([1, 2, 3])], 'food.png', { type: 'image/png' });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('publish-review upload adapter', () => {
  it('posts multipart form data and returns the first url', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { urls: ['http://192.168.10.7:9000/review-images/a.png'] },
      }),
    );

    const result = await uploadReviewImage(sampleImage());

    const [requestUrl, init] = fetchMock.mock.calls[0] ?? [];
    if (typeof requestUrl !== 'string') {
      throw new TypeError('expected fetch to be called with a URL string');
    }
    expect(new URL(requestUrl, 'http://localhost').pathname).toBe(
      '/api/v1/reviews/upload/review-images',
    );
    expect(init?.method).toBe('POST');
    const body = init?.body;
    expect(body).toBeInstanceOf(FormData);
    if (body instanceof FormData) {
      expect(body.get('images')).toBeInstanceOf(File);
    }

    expect(result).toEqual({
      ok: true,
      data: 'http://192.168.10.7:9000/review-images/a.png',
    });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 5000, message: '上传失败', data: null }),
    );

    const result = await uploadReviewImage(sampleImage());

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '上传失败' } });
  });

  it('treats an empty urls payload as a format error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { urls: [] } }),
    );

    const result = await uploadReviewImage(sampleImage());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('unknown');
    }
  });

  it('returns a normalized error when fetch rejects, never throws', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await uploadReviewImage(sampleImage());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});
