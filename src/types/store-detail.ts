export type StoreDetailReviewItem = {
  id: string;
  authorName: string;
  authorAvatarUrl?: string;
  publishedAt: string;
  verified: boolean;
  rating: number;
  contentSummary: string;
  images: string[];
  imagesTotalCount?: number;
  metrics: {
    likes: number;
    comments: number;
  };
  isLatest?: boolean;
};

export type StoreDetailData = {
  id: string;
  name: string;
  category: string;
  scopeLabel: string;
  locationDescription: string;
  address: string;
  rating: number | null;
  reviewsCount: number;
  pricePerPerson: number | null;
  openHours: string;
  verified: boolean;
  primaryImageUrl: string;
  hasPrimaryImage?: boolean;
  thumbnailUrls: string[];
  scoreOverview: {
    rating: number | null;
    reviewsCount: number;
    verifiedPercent: number | null;
  };
  info: {
    address?: string;
    openHours?: string;
    category?: string;
    locationDescription?: string;
  };
  reviews?: StoreDetailReviewItem[];
};
