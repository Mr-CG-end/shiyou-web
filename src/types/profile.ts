import type { ReviewCategoryKey } from './home';

export type ProfileUser = {
  nickname: string;
  bio: string;
  city: string;
  joinDate: string;
  avatar: string;
  reviewsCount: number;
  likesReceived: number;
  likesGiven: number;
};

type ProfileReviewImage = {
  src: string;
  altSuffix?: string;
  badge?: string;
};

type ProfileReviewAuthor = {
  name: string;
  avatar: string;
  tag?: string;
};

export type ProfileReviewItem = {
  id: string;
  storeName: string;
  storeType: string;
  storeThumb: string;
  distanceMeters: number;
  verified: boolean;
  rating: number;
  pricePerPerson: string;
  body: string;
  images: ProfileReviewImage[];
  author: ProfileReviewAuthor;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  keyTags: string[];
  categoryKey: Exclude<ReviewCategoryKey, 'overall'>;
};

export type ProfileLikedReviewItem = {
  id: string;
  reviewId: string;
  storeName: string;
  authorName: string;
  summary: string;
  rating: number;
  thumb?: string;
  likedAt: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  viewCount: number;
};

export type ProfileOverview = {
  user: ProfileUser;
  avatarOptions: readonly string[];
};

export type ProfileReviewsResponse = {
  reviews: ProfileReviewItem[];
};

export type ProfileLikesResponse = {
  likes: ProfileLikedReviewItem[];
};

export type ProfileUpdateInput = Partial<Pick<ProfileUser, 'avatar' | 'nickname' | 'bio' | 'city'>>;

export type ProfileDeleteResponse = {
  deletedId: string;
};
