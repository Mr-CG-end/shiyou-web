export type ReviewViewerRole = 'guest' | 'user' | 'owner';

export type ReviewInteractionState = 'none' | 'liked' | 'disliked';

export type ReviewComment = {
  id: string;
  author: {
    id: string;
    name: string;
    avatarUrl?: string;
    tag?: string;
  };
  content: string;
  timeAgo: string;
  likes: number;
  isLiked?: boolean;
  location?: string;
  replies?: ReviewComment[];
  replyTo?: string;
};

export type ReviewDetailData = {
  id: string;
  viewerRole?: ReviewViewerRole;
  interactionState?: ReviewInteractionState;
  store: {
    id: string;
    name: string;
    coverUrl: string;
    category: string;
    verifiedInfo: string;
    distanceMeters: number;
    rating: number;
    pricePerPerson: number;
    address: string;
    openHours: string;
  };
  author: {
    id: string;
    name: string;
    avatarUrl?: string;
    tag?: string;
  };
  timeAgo: string;
  isPublished: boolean;
  content: string;
  images: string[];
  tags: string[];
  subRatings: {
    taste: number;
    value: number;
    environment: number;
    service: number;
  };
  metrics: {
    likes: number;
    dislikes: number;
    commentsCount: number;
  };
  comments: ReviewComment[];
};

const RETAO_REVIEW_DETAIL: ReviewDetailData = {
  id: 'review-retao',
  viewerRole: 'user',
  interactionState: 'liked',
  store: {
    id: 'shop-1',
    name: '热涛食堂二楼',
    coverUrl: '/assets/mock/mobile-home/stores/store-retao-canteen.webp',
    category: '风味档口',
    verifiedInfo: '已验证消费',
    distanceMeters: 380,
    rating: 4.8,
    pricePerPerson: 22,
    address: '西区食堂二楼右侧',
    openHours: '10:30-20:30',
  },
  author: {
    id: 'user-1',
    name: '小熊软糖',
    avatarUrl: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
    tag: '大二',
  },
  timeAgo: '2小时前',
  isPublished: true,
  content:
    '点了番茄肥牛饭和酸梅汤！番茄很浓郁，肥牛也很多，米饭粒粒分明，酸梅汤解腻必备。干饭人狂喜！',
  images: [
    '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
    '/assets/mock/mobile-home/food/drink-iced-plum.webp',
    '/assets/mock/mobile-home/food/food-glazed-fried-chicken.webp',
  ],
  tags: ['番茄肥牛饭', '分量足', '酸甜开胃', '性价比高'],
  subRatings: {
    taste: 4.8,
    value: 4.7,
    environment: 4.5,
    service: 4.8,
  },
  metrics: {
    likes: 128,
    dislikes: 4,
    commentsCount: 32,
  },
  comments: [
    {
      id: 'comment-1',
      author: {
        id: 'user-2',
        name: '芝士奶盖好喝',
        avatarUrl: '/assets/mock/mobile-home/avatars/avatar-review-bluehair.webp',
        tag: '大三',
      },
      content: '这家番茄肥牛饭我也超爱，汤汁拌饭真的绝。',
      timeAgo: '2小时前',
      location: '河南师范大学',
      likes: 38,
      isLiked: true,
      replies: [
        {
          id: 'reply-1',
          author: {
            id: 'user-3',
            name: '饭饭不犯困',
            avatarUrl: '/assets/mock/mobile-home/avatars/avatar-review-beigebob.webp',
            tag: '大二',
          },
          replyTo: '芝士奶盖好喝',
          content: '午饭会经常来吃，排队也还好。',
          timeAgo: '1小时前',
          location: '河南师范大学',
          likes: 12,
        },
        {
          id: 'reply-2',
          author: {
            id: 'user-4',
            name: '干饭人',
            avatarUrl: '/assets/mock/mobile-home/avatars/avatar-review-longdark.webp',
            tag: '大一',
          },
          replyTo: '饭饭不犯困',
          content: '下次带我一个！',
          timeAgo: '30分钟前',
          location: '河南师范大学',
          likes: 2,
        },
        {
          id: 'reply-3',
          author: {
            id: 'user-6',
            name: '番茄研究员',
            avatarUrl: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
            tag: '大四',
          },
          replyTo: '芝士奶盖好喝',
          content: '酸梅汤也很配，下午去还有冰的。',
          timeAgo: '12分钟前',
          location: '河南师范大学',
          likes: 1,
        },
      ],
    },
    {
      id: 'comment-2',
      author: {
        id: 'user-5',
        name: '可乐加冰呀',
        avatarUrl: '/assets/mock/mobile-home/avatars/avatar-author-boy.webp',
        tag: '大四',
      },
      content: '酸梅汤好喝！解腻，绝绝子。',
      timeAgo: '3小时前',
      location: '河南师范大学',
      likes: 21,
    },
  ],
};

const REVIEW_DETAIL_BY_ID: Record<string, ReviewDetailData> = {
  'review-retao': RETAO_REVIEW_DETAIL,
  'review-detail-1': {
    ...RETAO_REVIEW_DETAIL,
    id: 'review-detail-1',
  },
};

export const MOCK_REVIEW_DETAIL = RETAO_REVIEW_DETAIL;

export const MOCK_REVIEW_DETAILS = Object.values(REVIEW_DETAIL_BY_ID);

export function getMockReviewDetailById(id: string): ReviewDetailData | undefined {
  return REVIEW_DETAIL_BY_ID[id];
}
