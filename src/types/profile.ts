/**
 * 个人中心类型契约。
 * - `ProfileUser`: `GET /users/profile` 经 adapter 映射后的本人资料形状
 * - `ProfileLikedReviewItem`: 我的点赞列表项（与首页 `ReviewFeedItem` 字段有差异，独立定义）
 */
export type ProfileUser = {
  id: string;
  nickname: string;
  avatar: string;
  bio: string;
  city: string;
  /** 已格式化的加入时间，如「2026 年 5 月加入」 */
  joinDate: string;
  /** 发布评价数（后端 review_count） */
  reviewsCount: number;
  /** 获赞总数（后端 receive_like_count） */
  likesReceived: number;
  /** 我的点赞数（后端 like_count） */
  likesGiven: number;
};

export type ProfileUpdateInput = {
  nickname?: string;
  bio?: string;
  city?: string;
};

export type ProfileLikedReviewItem = {
  id: string;
  reviewId: string;
  storeName: string;
  rating: number;
  authorName: string;
  thumb?: string;
  summary: string;
  likedAt: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  viewCount: number;
};
