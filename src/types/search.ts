export type SearchResultType = 'posts' | 'shops';

export type SearchReviewSort = 'comprehensive' | 'latest' | 'hot';

export type SearchStatus = 'suggestions' | 'normal' | 'loading' | 'empty' | 'error';

export type SearchShopResult = {
  id: string;
  name: string;
  thumb: string;
  location: string;
  rating: number;
  reviewCount: number;
  pricePerPerson: string;
};
