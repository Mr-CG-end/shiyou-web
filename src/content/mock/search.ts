import type { SearchPostResult, SearchShopResult } from '@/types/search';
import { homeReviewFeed } from './mobile-home';
import type { ReviewFeedItem } from './mobile-home';

export const searchRecentHistory: string[] = ['番茄肥牛饭', '熊猫炸鸡', '芝士奶盖好喝', '食堂二楼'];

const searchPostDislikeCount: Record<string, number> = {
  'review-retao': 4,
  'review-panda': 3,
  'review-canteen-noodle': 2,
};

export const searchShopsResult: SearchShopResult[] = [
  {
    id: 'shop-retao-canteen',
    name: '松瀚食堂二楼',
    thumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    location: '二楼风味档口',
    rating: 4.6,
    reviewCount: 126,
    pricePerPerson: '18',
  },
  {
    id: 'shop-panda-chicken',
    name: '熊猫炸鸡',
    thumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    location: '东区商业街',
    rating: 4.8,
    reviewCount: 342,
    pricePerPerson: '22',
  },
  {
    id: 'shop-noodle',
    name: '老王牛肉面',
    thumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    location: '南门外美食街',
    rating: 4.3,
    reviewCount: 89,
    pricePerPerson: '15',
  },
];

function toSearchPostResult(item: ReviewFeedItem): SearchPostResult {
  return {
    author: item.author,
    body: item.body,
    categoryKey: item.categoryKey,
    commentCount: item.commentCount,
    id: item.id,
    images: item.images,
    keyTags: item.keyTags,
    dislikeCount: searchPostDislikeCount[item.id] ?? 0,
    likeCount: item.likeCount,
    pricePerPerson: item.pricePerPerson,
    publishedAt: item.publishedAt,
    rating: item.rating,
    storeName: item.storeName,
    storeThumb: item.storeThumb,
    storeType: item.storeType,
    verified: item.verified,
  };
}

export const searchPostsResult: SearchPostResult[] = [
  homeReviewFeed[0], // 热涛食堂二楼
  homeReviewFeed[1], // 熊猫炸鸡
  homeReviewFeed[5], // 面馆
]
  .filter((item): item is ReviewFeedItem => item !== undefined)
  .map(toSearchPostResult);
