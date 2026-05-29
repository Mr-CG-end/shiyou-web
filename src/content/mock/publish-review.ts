// 发布评价模块的 mock 数据。
//
// spec：docs/design/publish-review/ui-spec.md
// - 仅用 mock 演示前端流程；真实店铺与提交均由后端返回。
// - 复用 public/assets/mock/mobile-home 的店铺、食物、头像，避免重复造素材。

export type PublishStoreScope = 'in' | 'out';

export type PublishExistingStore = {
  id: string;
  name: string;
  category: string;
  scope: PublishStoreScope;
  scopeLabel: string;
  university?: string;
  campusType?: string;
  address: string;
  locationDescription: string;
  latitude?: number;
  longitude?: number;
  distanceMeters: number;
  pricePerPerson: number;
  rating: number;
  verified: boolean;
  thumbnailUrl: string;
  recentlyReviewed?: boolean;
};

const RETAO: PublishExistingStore = {
  id: 'shop-1',
  name: '热涛食堂二楼',
  category: '风味档口 · 米饭套餐',
  scope: 'in',
  scopeLabel: '校内 · 食堂档口',
  university: '河南师范大学',
  campusType: '食堂档口',
  address: '河南师范大学东区食堂二楼',
  locationDescription: '大学城食堂二楼右侧风味档口',
  distanceMeters: 380,
  pricePerPerson: 22,
  rating: 4.8,
  verified: true,
  thumbnailUrl: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
  recentlyReviewed: true,
};

const PANDA: PublishExistingStore = {
  id: 'shop-2',
  name: '熊猫炸鸡（西门店）',
  category: '炸鸡 / 小吃',
  scope: 'out',
  scopeLabel: '校外 · 快餐小吃',
  address: '建设路与平原路交叉口西 50 米',
  locationDescription: '校外西门夜市第一排',
  distanceMeters: 620,
  pricePerPerson: 28,
  rating: 4.6,
  verified: true,
  thumbnailUrl: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
};

const HUSHANG: PublishExistingStore = {
  id: 'shop-3',
  name: '沪上阿姨（大学城店）',
  category: '饮品 / 奶茶',
  scope: 'out',
  scopeLabel: '校外 · 饮品店',
  address: '建设路 88 号',
  locationDescription: '大学城商业街',
  distanceMeters: 850,
  pricePerPerson: 14,
  rating: 4.4,
  verified: true,
  thumbnailUrl: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
};

const CANTEEN: PublishExistingStore = {
  id: 'shop-4',
  name: '东区食堂一楼综合档口',
  category: '正餐 / 套餐',
  scope: 'in',
  scopeLabel: '校内 · 食堂档口',
  university: '河南师范大学',
  campusType: '食堂档口',
  address: '河南师范大学东区食堂一楼',
  locationDescription: '校内 · 东区食堂一楼综合区',
  distanceMeters: 410,
  pricePerPerson: 16,
  rating: 4.5,
  verified: true,
  thumbnailUrl: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
};

export const PUBLISH_STORE_DIRECTORY: PublishExistingStore[] = [RETAO, PANDA, HUSHANG, CANTEEN];

export const PUBLISH_RECENT_STORES: PublishExistingStore[] = [RETAO, CANTEEN];

export function findPublishStoreById(id: string | undefined): PublishExistingStore | undefined {
  if (!id) {
    return undefined;
  }
  return PUBLISH_STORE_DIRECTORY.find((store) => store.id === id);
}

/**
 * 根据关键词在 mock 店铺目录中筛选；空关键词返回全部。
 * 仅用于前端 mock 演示；真实搜索应由服务端处理。
 * @param stores 待过滤的店铺列表。
 * @param keyword 关键词，命中名称 / 品类 / 学校（模糊）。
 * @param scope 范围筛选；all 表示不限。
 * @returns 命中筛选条件的店铺列表。
 */
export function filterPublishStores(
  stores: readonly PublishExistingStore[],
  keyword: string,
  scope: 'all' | PublishStoreScope,
): PublishExistingStore[] {
  const k = keyword.trim().toLowerCase();
  return stores.filter((store) => {
    if (scope !== 'all' && store.scope !== scope) {
      return false;
    }
    if (!k) {
      return true;
    }
    return (
      store.name.toLowerCase().includes(k) ||
      store.category.toLowerCase().includes(k) ||
      (store.university?.toLowerCase().includes(k) ?? false)
    );
  });
}

export const PUBLISH_REVIEW_SAMPLE_IMAGES = [
  '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
  '/assets/mock/mobile-home/food/drink-iced-plum.webp',
  '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
  '/assets/mock/mobile-home/food/food-korean-fried-chicken.webp',
] as const;
