export type ReviewViewerRole = 'guest' | 'user' | 'owner';

export type ReviewInteractionState = 'none' | 'liked';

export type ReviewDetailImage = {
  displayUrl: string;
  originalUrl: string;
};

export type ReviewComment = {
  id: string;
  author: {
    id: string;
    name: string;
    avatarUrl?: string;
    tag?: string;
  };
  content: string;
  timeAgo: string;
  likes: number;
  isLiked?: boolean;
  location?: string;
  replies?: ReviewComment[];
  replyTo?: string;
};

export type ReviewDetailData = {
  id: string;
  viewerRole?: ReviewViewerRole;
  interactionState?: ReviewInteractionState;
  verifiedStatus: number;
  store: {
    id: string;
    name: string;
    coverUrl: string;
    verifiedInfo: string;
    rating: number;
    pricePerPerson: number;
    address: string;
    openHours: string;
  };
  author: {
    id: string;
    name: string;
    avatarUrl?: string;
    tag?: string;
  };
  timeAgo: string;
  isPublished: boolean;
  content: string;
  images: ReviewDetailImage[];
  tags: string[];
  subRatings: {
    taste: number;
    value: number;
    environment: number;
    service: number;
  };
  metrics: {
    likes: number;
    commentsCount: number;
  };
  comments: ReviewComment[];
};
