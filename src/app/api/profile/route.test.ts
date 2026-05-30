import { describe, expect, it } from 'vitest';
import { GET, PATCH } from './route';

async function readJson(response: Response): Promise<unknown> {
  const payload: unknown = await response.json();
  return payload;
}

describe('profile mock route', () => {
  it('returns profile overview data', async () => {
    const response = GET();

    await expect(readJson(response)).resolves.toMatchObject({
      user: {
        nickname: '惠琳',
        city: '新乡',
        reviewsCount: 12,
      },
      avatarOptions: expect.arrayContaining([
        '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
      ]),
    });
  });

  it('returns submitted profile fields without mutating the fixture', async () => {
    const response = await PATCH(
      new Request('http://localhost/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          nickname: '食友新昵称',
          bio: '新的校园美食签名',
          city: '郑州',
          avatar: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
        }),
      }),
    );

    await expect(readJson(response)).resolves.toMatchObject({
      user: {
        nickname: '食友新昵称',
        bio: '新的校园美食签名',
        city: '郑州',
        avatar: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
      },
    });

    const nextResponse = GET();
    await expect(readJson(nextResponse)).resolves.toMatchObject({
      user: {
        nickname: '惠琳',
        city: '新乡',
      },
    });
  });
});
