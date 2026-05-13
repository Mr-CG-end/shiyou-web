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
  /** 需求 3.1：首页卡片最多展示 2 个关键标签；多条标签时按顺序取前 2 */
  keyTags: string[];
  /** 所属分类，用于首页 chips 过滤（hot / latest 两项不基于 category） */
  categoryKey: Exclude<ReviewCategoryKey, 'hot' | 'latest'>;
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
    keyTags: ['分量十足', '性价比高'],
    categoryKey: 'canteen',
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
    keyTags: ['香辣过瘾', '夜宵首选'],
    categoryKey: 'gate-shop',
  },
  {
    id: 'review-hushangayi',
    storeName: '沪上阿姨(大学城店)',
    storeType: '奶茶咖啡',
    storeThumb: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
    distanceMeters: 240,
    verified: true,
    rating: 4.6,
    pricePerPerson: '16',
    body: '黑钻杨枝甘露这次浓度终于够了！芒果是真芒果，西米Q弹，西柚的微苦让整杯回味更长。下午自习续命好搭子。',
    images: [
      {
        src: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
        altSuffix: '沪上阿姨门店',
      },
    ],
    author: {
      name: '冰柜守门员',
      avatar: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
      tag: '大一',
    },
    publishedAt: '4小时前',
    likeCount: 64,
    commentCount: 12,
    keyTags: ['甜而不腻', '上餐快'],
    categoryKey: 'tea-coffee',
  },
  {
    id: 'review-late-night-stew',
    storeName: '夜归人砂锅米线',
    storeType: '夜宵摊位',
    storeThumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    distanceMeters: 520,
    verified: false,
    rating: 4.5,
    pricePerPerson: '15',
    body: '晚自习出来一碗砂锅米线刚刚好，汤底浓郁，蔬菜豆腐都给得很大方。摊主大叔记得我之前点的口味，还顺手多放了点香菜。',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        altSuffix: '砂锅米线特写',
      },
      {
        src: '/assets/mock/mobile-home/food/drink-iced-plum.webp',
        altSuffix: '夜宵酸梅汤',
      },
    ],
    author: {
      name: '熬夜协会会长',
      avatar: '/assets/mock/mobile-home/avatars/avatar-review-longdark.webp',
      tag: '大四',
    },
    publishedAt: '昨天 23:48',
    likeCount: 142,
    commentCount: 27,
    keyTags: ['夜宵首选', '现做现卖'],
    categoryKey: 'late-night',
  },
  {
    id: 'review-delivery-rice',
    storeName: '黄焖鸡米饭(校门外卖店)',
    storeType: '外卖店铺',
    storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    distanceMeters: 760,
    verified: true,
    rating: 4.3,
    pricePerPerson: '18',
    body: '雨天点的外卖，半小时就送到，包装一点没洒。鸡肉嫩，香菇够味，下饭神器。一份够两个人分。',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        altSuffix: '黄焖鸡米饭',
      },
    ],
    author: {
      name: '雨天不出门',
      avatar: '/assets/mock/mobile-home/avatars/avatar-review-beigebob.webp',
      tag: '大二',
    },
    publishedAt: '今天 12:35',
    likeCount: 56,
    commentCount: 9,
    keyTags: ['配送准时', '分量十足'],
    categoryKey: 'delivery',
  },
  {
    id: 'review-canteen-noodle',
    storeName: '一食堂三楼面馆',
    storeType: '面食粉类',
    storeThumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    distanceMeters: 120,
    verified: false,
    rating: 4.4,
    pricePerPerson: '12',
    body: '红烧牛肉面 8 块钱给到 4 块大牛肉，面条爽滑，汤头浓郁还能免费续。食堂阿姨手抖也抖在我这边了！',
    images: [
      {
        src: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
        altSuffix: '食堂二楼环境',
      },
      {
        src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        altSuffix: '红烧牛肉面',
      },
    ],
    author: {
      name: '面食爱好者',
      avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
      tag: '大三',
    },
    publishedAt: '今天 11:42',
    likeCount: 88,
    commentCount: 21,
    keyTags: ['超值划算', '排队短'],
    categoryKey: 'canteen',
  },
  {
    id: 'review-gate-skewers',
    storeName: '老王烧烤炸串',
    storeType: '校门口小店',
    storeThumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    distanceMeters: 320,
    verified: true,
    rating: 4.5,
    pricePerPerson: '28',
    body: '烤面筋灵魂！外焦里嫩，酱料够辣够香。老板会主动问要不要少辣多孜然，服务挺到位。就是周五人很多要等。',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
        altSuffix: '招牌烤面筋',
      },
      {
        src: '/assets/mock/mobile-home/food/food-korean-fried-chicken.webp',
        altSuffix: '烤鸡翅拼盘',
      },
      {
        src: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
        altSuffix: '小店门头',
      },
    ],
    author: {
      name: '油烟侦察兵',
      avatar: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
      tag: '大二',
    },
    publishedAt: '昨天 21:10',
    likeCount: 132,
    commentCount: 38,
    keyTags: ['香辣过瘾', '服务热情'],
    categoryKey: 'gate-shop',
  },
  {
    id: 'review-coffee-study',
    storeName: '豆芽咖啡(图书馆店)',
    storeType: '奶茶咖啡',
    storeThumb: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
    distanceMeters: 95,
    verified: false,
    rating: 4.2,
    pricePerPerson: '14',
    body: '美式 9.9 已经很良心，今天试了生椰拿铁，奶香突出不甜腻。学习区桌子宽敞，插座也多，缺点是中午人多座位紧张。',
    images: [
      {
        src: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
        altSuffix: '咖啡馆吧台',
      },
    ],
    author: {
      name: '续命研究所',
      avatar: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
      tag: '大四',
    },
    publishedAt: '今天 09:18',
    likeCount: 47,
    commentCount: 14,
    keyTags: ['性价比高', '环境整洁'],
    categoryKey: 'tea-coffee',
  },
  {
    id: 'review-delivery-cold-noodle',
    storeName: '凉皮王(大学城外卖)',
    storeType: '外卖店铺',
    storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    distanceMeters: 980,
    verified: false,
    rating: 4.1,
    pricePerPerson: '13',
    body: '夏天必点。酱料和凉皮分开装，自己拌不会泡软。麻酱给得很足，黄瓜丝清爽，三十多度的天吃一口就活过来了。',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
        altSuffix: '麻酱凉皮',
      },
      {
        src: '/assets/mock/mobile-home/food/drink-iced-plum.webp',
        altSuffix: '酸梅汤搭配',
      },
    ],
    author: {
      name: '凉皮重度依赖',
      avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
      tag: '大一',
    },
    publishedAt: '今天 13:02',
    likeCount: 39,
    commentCount: 6,
    keyTags: ['包装精美', '清淡健康'],
    categoryKey: 'delivery',
  },
  {
    id: 'review-late-night-bbq',
    storeName: '北门夜市烤冷面',
    storeType: '夜宵摊位',
    storeThumb: '/assets/mock/mobile-home/stores/store-panda-fried-chicken.webp',
    distanceMeters: 450,
    verified: true,
    rating: 4.6,
    pricePerPerson: '10',
    body: '凌晨一点出摊还在排队。加双蛋加里脊只要 10 块，刷酱手不手抖看心情，建议早点去。打包带回宿舍配剧很满足。',
    images: [
      {
        src: '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
        altSuffix: '招牌烤冷面',
      },
    ],
    author: {
      name: '夜里加班人',
      avatar: '/assets/mock/mobile-home/avatars/avatar-review-longdark.webp',
      tag: '大三',
    },
    publishedAt: '昨天 01:22',
    likeCount: 188,
    commentCount: 43,
    keyTags: ['超值划算', '现做现卖'],
    categoryKey: 'late-night',
  },
];
