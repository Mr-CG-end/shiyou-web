export type SearchResultType = 'posts' | 'shops';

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
