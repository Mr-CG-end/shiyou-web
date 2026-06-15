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
  confirmStatus?: number;
  shopScope?: number;
  internalShopType?: number | null;
};

const RETAO_STORE_DETAIL: StoreDetailData = {
  id: 'shop-1',
  name: '热涛食堂二楼',
  category: '食堂档口',
  scopeLabel: '校内 · 食堂档口',
  locationDescription: '大学城食堂二楼 · 风味档口',
  address: '河南师范大学东区食堂二楼',
  rating: 4.8,
  reviewsCount: 126,
  pricePerPerson: 22,
  openHours: '10:00 - 21:00',
  verified: true,
  primaryImageUrl: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
  thumbnailUrls: [
    '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
    '/assets/mock/mobile-home/food/drink-iced-plum.webp',
    '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
  ],
  scoreOverview: {
    rating: 4.8,
    reviewsCount: 126,
    verifiedPercent: 82,
  },
  info: {
    address: '河南师范大学东区食堂二楼',
    openHours: '10:00 - 21:00',
    category: '风味档口 · 米饭套餐 / 汤饮',
    locationDescription: '校内 · 大学城食堂二楼右侧风味档口',
  },
  reviews: [
    {
      id: 'review-retao-1',
      authorName: '小熊软糖',
      authorAvatarUrl: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
      publishedAt: '2 小时前',
      verified: true,
      rating: 4.9,
      contentSummary:
        '番茄肥牛饭绝绝子，酸甜浓郁的番茄汤汁裹着肥牛，拌饭一绝。酸梅汤冰冰凉凉，解腻必备。',
      images: [
        '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        '/assets/mock/mobile-home/food/drink-iced-plum.webp',
        '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
      ],
      imagesTotalCount: 4,
      metrics: { likes: 128, comments: 32 },
      isLatest: true,
    },
    {
      id: 'review-retao-2',
      authorName: '快乐干饭人',
      authorAvatarUrl: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
      publishedAt: '昨天',
      verified: true,
      rating: 4.7,
      contentSummary:
        '出餐速度真的快，赶课前来吃也来得及。米饭很饱满，肥牛分量给得诚心，酱料咸淡刚好。',
      images: [
        '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
        '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
      ],
      imagesTotalCount: 2,
      metrics: { likes: 76, comments: 12 },
    },
    {
      id: 'review-retao-3',
      authorName: '芝士奶盖好喝',
      authorAvatarUrl: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
      publishedAt: '3 天前',
      verified: false,
      rating: 4.5,
      contentSummary: '环境比较干净，餐盘是陶瓷的不是塑料盘，吃起来体验更好。中午人多记得早点去。',
      images: [],
      metrics: { likes: 41, comments: 6 },
    },
  ],
};

const STORE_DETAIL_BY_ID: Record<string, StoreDetailData> = {
  'shop-1': RETAO_STORE_DETAIL,
  'store-retao': RETAO_STORE_DETAIL,
};

export const MOCK_STORE_DETAIL = RETAO_STORE_DETAIL;

export function getMockStoreDetailById(id: string): StoreDetailData | undefined {
  return STORE_DETAIL_BY_ID[id];
}
