import { profileMockReviews } from '@/content/mock/profile';
import type { ProfileReviewsResponse } from '@/types/profile';

export function GET(): Response {
  const response: ProfileReviewsResponse = {
    reviews: [...profileMockReviews],
  };
  return Response.json(response);
}
