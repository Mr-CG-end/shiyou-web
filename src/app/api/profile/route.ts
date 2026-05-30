import { profileMockAvatarOptions, profileMockUser } from '@/content/mock/profile';
import type { ProfileOverview, ProfileUpdateInput, ProfileUser } from '@/types/profile';

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const body: unknown = await request.json();
    return body;
  } catch {
    return null;
  }
}

function getStringField(
  body: Record<string, unknown>,
  key: keyof ProfileUpdateInput,
): string | null {
  const value = body[key];
  return typeof value === 'string' ? value : null;
}

function makeProfileOverview(user: ProfileUser): ProfileOverview {
  return {
    user,
    avatarOptions: [...profileMockAvatarOptions],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function GET(): Response {
  return Response.json(makeProfileOverview(profileMockUser));
}

export async function PATCH(request: Request): Promise<Response> {
  const rawBody = await readJsonBody(request);
  const body = isRecord(rawBody) ? rawBody : {};

  const user: ProfileUser = {
    ...profileMockUser,
    avatar: getStringField(body, 'avatar') ?? profileMockUser.avatar,
    nickname: getStringField(body, 'nickname') ?? profileMockUser.nickname,
    bio: getStringField(body, 'bio') ?? profileMockUser.bio,
    city: getStringField(body, 'city') ?? profileMockUser.city,
  };

  return Response.json(makeProfileOverview(user));
}
