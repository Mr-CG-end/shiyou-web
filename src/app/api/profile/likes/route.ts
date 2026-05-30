import { profileMockLikedReviews } from '@/content/mock/profile';
import type { ProfileLikesResponse } from '@/types/profile';

export function GET(): Response {
  const response: ProfileLikesResponse = {
    likes: [...profileMockLikedReviews],
  };
  return Response.json(response);
}
