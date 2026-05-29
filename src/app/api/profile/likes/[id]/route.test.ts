import { describe, expect, it } from 'vitest';
import { DELETE } from './route';

async function readJson(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('profile like delete mock route', () => {
  it('echoes deleted liked item id', async () => {
    const response = await DELETE(new Request('http://localhost/api/profile/likes/liked-1'), {
      params: Promise.resolve({ id: 'liked-1' }),
    });

    await expect(readJson(response)).resolves.toEqual({
      deletedId: 'liked-1',
    });
  });
});
