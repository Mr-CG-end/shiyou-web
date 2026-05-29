import { describe, expect, it } from 'vitest';
import { GET } from './route';

async function readJson(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('profile likes mock route', () => {
  it('returns current user liked reviews', async () => {
    const response = GET();

    await expect(readJson(response)).resolves.toMatchObject({
      likes: expect.arrayContaining([
        expect.objectContaining({
          id: 'liked-1',
          reviewId: 'review-retao',
          storeName: '热涛食堂二楼',
        }),
      ]),
    });
  });
});
