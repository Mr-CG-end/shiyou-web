import { describe, expect, it } from 'vitest';
import { GET } from './route';

async function readJson(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('profile reviews mock route', () => {
  it('returns current user review list', async () => {
    const response = GET();

    await expect(readJson(response)).resolves.toMatchObject({
      reviews: expect.arrayContaining([
        expect.objectContaining({
          id: 'review-retao',
          storeName: '热涛食堂二楼',
          author: expect.objectContaining({
            name: '惠琳',
          }),
        }),
      ]),
    });
  });
});
