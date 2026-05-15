import type { SearchShopResult } from '@/types/search';
import { homeReviewFeed } from './mobile-home';
import type { ReviewFeedItem } from './mobile-home';

export const searchRecentHistory: string[] = ['番茄肥牛饭', '熊猫炸鸡', '芝士奶盖好喝', '食堂二楼'];

export const searchShopsResult: SearchShopResult[] = [
  {
    id: 'shop-retao-canteen',
    name: '松瀚食堂二楼',
    thumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    type: '学校食堂 · 中式快餐',
    school: '河南师范大学',
    location: '二楼风味档口',
    rating: 4.6,
    reviewCount: 126,
    pricePerPerson: '18',
    keyTags: ['番茄肥牛饭好吃', '菜品丰富'],
  },
  {
    id: 'shop-panda-chicken',
    name: '熊猫炸鸡',
    thumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    type: '周边小吃 · 炸鸡',
    school: '河南师范大学',
    location: '东区商业街',
    rating: 4.8,
    reviewCount: 342,
    pricePerPerson: '22',
    keyTags: ['外酥里嫩', '酱汁浓郁'],
  },
  {
    id: 'shop-noodle',
    name: '老王牛肉面',
    thumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    type: '周边小吃 · 面馆',
    school: '新乡医学院',
    location: '南门外美食街',
    rating: 4.3,
    reviewCount: 89,
    pricePerPerson: '15',
    keyTags: ['分量很足', '汤头鲜美'],
  },
];

export const searchPostsResult: ReviewFeedItem[] = [
  homeReviewFeed[0], // 热涛食堂二楼
  homeReviewFeed[1], // 熊猫炸鸡
  homeReviewFeed[5], // 面馆
].filter((item): item is ReviewFeedItem => item !== undefined);
