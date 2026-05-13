import type { ReviewFeedItem } from './mobile-home';

type ProfileMockUser = {
  nickname: string;
  bio: string;
  city: string;
  joinDate: string;
  avatar: string;
  reviewsCount: number;
  likesReceived: number;
  likesGiven: number;
};

export const profileMockUser: ProfileMockUser = {
  nickname: '惠琳',
  bio: '美食治愈一切，认真记录校园里的好味道',
  city: '新乡',
  joinDate: '2026 年 3 月加入',
  avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
  reviewsCount: 12,
  likesReceived: 128,
  likesGiven: 36,
};

/** 编辑资料页可切换的备选头像，复用首页评价头像素材，避免引入新资源 */
export const profileMockAvatarOptions: readonly string[] = [
  '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
  '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
  '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
  '/assets/mock/mobile-home/avatars/avatar-review-longdark.webp',
  '/assets/mock/mobile-home/avatars/avatar-review-beigebob.webp',
];

/**
 * 我的评价 mock 数据，复用首页评价卡类型；
 * 本人视角下作者一律为 profileMockUser 自己。
 */
export const profileMockReviews: ReviewFeedItem[] = [
  {
    id: 'review-retao',
    storeName: '热涛食堂二楼',
    storeType: '风味档口',
    storeThumb: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    distanceMeters: 320,
    verified: true,
    rating: 4.8,
    pricePerPerson: '22',
    body: '今天去了二楼新开的番茄肥牛饭档口，分量足、酸梅汤解腻，性价比拉满。强推招牌的肥牛饭和酸梅汤。',
    images: [
      { src: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp', altSuffix: '番茄肥牛饭' },
      { src: '/assets/mock/mobile-home/food/drink-iced-plum.webp', altSuffix: '酸梅汤' },
      {
        src: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
        altSuffix: '热涛食堂二楼门面',
      },
    ],
    author: {
      name: profileMockUser.nickname,
      avatar: profileMockUser.avatar,
      tag: '大二',
    },
    publishedAt: '2 小时前',
    likeCount: 42,
    commentCount: 6,
    keyTags: ['味道好', '分量足'],
    categoryKey: 'canteen',
  },
  {
    id: 'review-mister-tea',
    storeName: '沪上阿姨(大学城店)',
    storeType: '奶茶咖啡',
    storeThumb: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
    distanceMeters: 480,
    verified: true,
    rating: 4.5,
    pricePerPerson: '16',
    body: '芝芝桃桃和血糯米奶茶都不踩雷，店员姐姐很会挑芋圆熟度。下午茶时段会送一小份小料。',
    images: [
      { src: '/assets/mock/mobile-home/stores/store-hushangayi.webp', altSuffix: '沪上阿姨门店' },
    ],
    author: {
      name: profileMockUser.nickname,
      avatar: profileMockUser.avatar,
      tag: '大二',
    },
    publishedAt: '昨天 15:08',
    likeCount: 28,
    commentCount: 3,
    keyTags: ['奶茶推荐'],
    categoryKey: 'tea-coffee',
  },
  {
    id: 'review-late-night-noodle',
    storeName: '夜里加班面馆',
    storeType: '夜宵',
    storeThumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    distanceMeters: 150,
    verified: false,
    rating: 4.2,
    pricePerPerson: '18',
    body: '凌晨一点还开着的面馆，老板特别会煮葱油拌面。深夜赶论文的最爱，性价比拉满。',
    images: [],
    author: {
      name: profileMockUser.nickname,
      avatar: profileMockUser.avatar,
      tag: '大二',
    },
    publishedAt: '3 天前',
    likeCount: 15,
    commentCount: 2,
    keyTags: ['深夜营业', '便宜'],
    categoryKey: 'late-night',
  },
];

export type LikedReviewItem = {
  /** 列表项稳定 key */
  id: string;
  /** 跳转评价详情用的评价 id */
  reviewId: string;
  storeName: string;
  authorName: string;
  /** 评价摘要，列表 line-clamp-2 */
  summary: string;
  rating: number;
  /** 缩略图，可选；为空时不展示首图区域（需求 32：如有） */
  thumb?: string;
  likedAt: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  viewCount: number;
};

/**
 * 我的点赞 mock 数据。按需求 31 倒序展示，并涵盖：
 * - 注销作者（authorName 显示为「已注销用户」）
 * - 无图条目（thumb 缺省）
 */
export const profileMockLikedReviews: LikedReviewItem[] = [
  {
    id: 'liked-1',
    reviewId: 'review-retao',
    storeName: '热涛食堂二楼',
    authorName: '快乐干饭人',
    summary: '今天去了二楼新开的番茄肥牛饭档口，分量足、酸梅汤解腻，性价比拉满。',
    rating: 4.8,
    thumb: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
    likedAt: '今天 14:02',
    likeCount: 862,
    dislikeCount: 4,
    commentCount: 38,
    viewCount: 5240,
  },
  {
    id: 'liked-2',
    reviewId: 'cheese-foam',
    storeName: '熊猫炸鸡',
    authorName: '芝士奶盖好喝',
    summary: '炸鸡皮酥到掉渣，鸡腿完全没有筋膜，外卖到学校还能保持脆度。蘸料给得也实在。',
    rating: 4.7,
    thumb: '/assets/mock/mobile-home/food/food-korean-fried-chicken.webp',
    likedAt: '昨天 21:30',
    likeCount: 318,
    dislikeCount: 2,
    commentCount: 21,
    viewCount: 1908,
  },
  {
    id: 'liked-3',
    reviewId: 'rice-ball',
    storeName: '热涛食堂二楼',
    authorName: '一只饭团子',
    summary: '食堂新窗口！双拼饭团 8 块钱给到大块红烧肉和卤蛋，清晨上课能续命到下午。',
    rating: 4.6,
    likedAt: '昨天 08:14',
    likeCount: 725,
    dislikeCount: 6,
    commentCount: 49,
    viewCount: 3650,
  },
  {
    id: 'liked-4',
    reviewId: 'no-sleepy',
    storeName: '夜里加班面馆',
    authorName: '已注销用户',
    summary: '这家夜宵我能吃一学期！蛤蜊面 12 块给得满满一海碗，葱油拌面更是绝。',
    rating: 4.5,
    thumb: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    likedAt: '3 天前',
    likeCount: 618,
    dislikeCount: 11,
    commentCount: 33,
    viewCount: 2870,
  },
  {
    id: 'liked-5',
    reviewId: 'review-mister-tea',
    storeName: '沪上阿姨(大学城店)',
    authorName: '冰柜守门员',
    summary: '芝芝桃桃和血糯米奶茶都不踩雷，店员姐姐很会挑芋圆熟度。',
    rating: 4.4,
    thumb: '/assets/mock/mobile-home/stores/store-hushangayi.webp',
    likedAt: '5 天前',
    likeCount: 209,
    dislikeCount: 3,
    commentCount: 14,
    viewCount: 1212,
  },
];
