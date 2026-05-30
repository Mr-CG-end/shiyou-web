import { describe, expect, it } from 'vitest';
import { DELETE } from './route';

async function readJson(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('profile review delete mock route', () => {
  it('echoes deleted review id', async () => {
    const response = await DELETE(
      new Request('http://localhost/api/profile/reviews/review-retao'),
      {
        params: Promise.resolve({ id: 'review-retao' }),
      },
    );

    await expect(readJson(response)).resolves.toEqual({
      deletedId: 'review-retao',
    });
  });
});
