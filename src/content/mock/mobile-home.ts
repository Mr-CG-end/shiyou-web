export type RankedStore = {
  id: string;
  rank: number;
  name: string;
  thumb: string;
  rating: number;
  pricePerPerson: string;
};

export type RankedReview = {
  id: string;
  rank: number;
  title: string;
  authorName: string;
  authorAvatar: string;
  description: string;
  likeCount: number;
};

export type ReviewCategoryKey =
  | 'hot'
  | 'latest'
  | 'canteen'
  | 'gate-shop'
  | 'delivery'
  | 'tea-coffee'
  | 'late-night';

type ReviewCategory = {
  id: ReviewCategoryKey;
  label: string;
};

type ReviewFeedImage = {
  src: string;
  altSuffix?: string;
  badge?: string;
};

type ReviewFeedAuthor = {
  name: string;
  avatar: string;
  tag?: string;
};

export type ReviewFeedItem = {
  id: string;
  storeName: string;
  storeType: string;
  storeThumb: string;
  distanceMeters: number;
  verified: boolean;
  rating: number;
  pricePerPerson: string;
  body: string;
  images: ReviewFeedImage[];
  author: ReviewFeedAuthor;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
};

export const homeRankedStores: RankedStore[] = [
  {
    id: 'retao-canteen',
    rank: 1,
    name: '热涛食堂二楼',
    thumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    rating: 4.8,
    pricePerPerson: '22',
  },
  {
    id: 'panda-fried-chicken',
    rank: 2,
    name: '熊猫炸鸡',
    thumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    rating: 4.7,
    pricePerPerson: '20',
  },
  {
    id: 'hushangayi',
    rank: 3,
    name: '沪上阿姨(大学城店)',
    thumb: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
    rating: 4.6,
    pricePerPerson: '16',
  },
];

export const homeRankedReviews: RankedReview[] = [
  {
    id: 'cheese-foam',
    rank: 1,
    title: '芝士奶盖好喝',
    authorName: '芝士奶盖好喝',
    authorAvatar: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
    description: '学校隐藏的宝藏小店',
    likeCount: 862,
  },
  {
    id: 'rice-ball',
    rank: 2,
    title: '一只饭团子',
    authorName: '一只饭团子',
    authorAvatar: '/assets/mock/mobile-home/avatars/avatar-review-longdark.webp',
    description: '食堂新窗口！好吃不贵',
    likeCount: 725,
  },
  {
    id: 'no-sleepy',
    rank: 3,
    title: '饭饭不犯困',
    authorName: '饭饭不犯困',
    authorAvatar: '/assets/mock/mobile-home/avatars/avatar-review-beigebob.webp',
    description: '这家夜宵我能吃一学期！',
    likeCount: 618,
  },
];

export const homeReviewCategories: ReviewCategory[] = [
  { id: 'hot', label: '热度' },
  { id: 'latest', label: '最新' },
  { id: 'canteen', label: '食堂档口' },
  { id: 'gate-shop', label: '校门口小店' },
  { id: 'delivery', label: '外卖' },
  { id: 'tea-coffee', label: '奶茶咖啡' },
  { id: 'late-night', label: '夜宵' },
];

export const homeReviewFeed: ReviewFeedItem[] = [
  {
    id: 'review-retao',
    storeName: '热涛食堂二楼',
    storeType: '风味档口',
    storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    distanceMeters: 380,
    verified: true,
    rating: 4.8,
    pricePerPerson: '22',
    body: '点了番茄肥牛饭和酸梅汤~ 番茄很浓郁，肥牛也很多~ 米饭粒粒分明，酸梅汤解腻必备！干饭人狂喜！',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        altSuffix: '番茄肥牛饭',
      },
      {
        src: '/assets/mock/mobile-home/food/drink-iced-plum.webp',
        altSuffix: '冰镇酸梅汤',
      },
      {
        src: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
        altSuffix: '档口环境',
      },
    ],
    author: {
      name: '小熊软糖',
      avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
      tag: '大二',
    },
    publishedAt: '2小时前',
    likeCount: 128,
    commentCount: 32,
  },
  {
    id: 'review-panda',
    storeName: '熊猫炸鸡',
    storeType: '炸鸡小吃',
    storeThumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    distanceMeters: 180,
    verified: true,
    rating: 4.7,
    pricePerPerson: '20',
    body: '招牌韩式炸鸡真的绝！外酥里嫩，酱料甜辣适中~ 配上年糕和可乐，追剧学习必备快乐套餐！',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-korean-fried-chicken.webp',
        altSuffix: '韩式炸鸡',
      },
      {
        src: '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
        altSuffix: '酱汁炸鸡',
      },
      {
        src: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
        altSuffix: '熊猫炸鸡门店',
      },
    ],
    author: {
      name: '快乐干饭人',
      avatar: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
      tag: '大三',
    },
    publishedAt: '昨天 19:23',
    likeCount: 96,
    commentCount: 18,
  },
];
