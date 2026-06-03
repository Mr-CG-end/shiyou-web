/**
 * 排行榜类型契约模块（Ranking_Types_Module）。
 *
 * 本模块为店铺评分榜与评价热度榜的 API 响应、前端消费形状的「单一事实来源」。
 * adapter 层与卡片组件必须共享下列类型，不允许在调用方再次声明等价形状或扩展字段。
 */

// ---------------------------------------------------------------------------
// 后端响应 shape
// ---------------------------------------------------------------------------

/** 后端返回的店铺榜单条目。 */
export type BackendShopRankingItem = {
  rank: number;
  score: number;
  targetId: number;
  targetName: string;
  coverImage: string;
  isVerified: boolean;
  ratingScore?: number;
  shopTagText?: string;
  addressText?: string;
  perCapitaText?: string;
  reviewCount?: number;
  labels?: string[];
};

/** 榜单元信息。 */
export type BackendRankingInfo = {
  rankingKey: string;
  rankingName: string;
  rankingType: number;
  reviewSubType: number;
  reviewSubTypeName: string;
  calculatedAt: string;
};

/** 分页信息。 */
export type BackendRankingPageInfo = {
  offset: number;
  limit: number;
  total: number;
  visibleTotal: number;
  maxVisible: number;
  hasMore: boolean;
};

/** 店铺评分榜完整 data 层。 */
export type BackendShopRankingData = {
  rankingInfo: BackendRankingInfo;
  pageInfo: BackendRankingPageInfo;
  list: BackendShopRankingItem[];
};

/** 后端返回的评价榜单条目。 */
export type BackendReviewRankingItem = {
  rank: number;
  score: number;
  targetId: number;
  targetName: string;
  coverImage: string;
  publishTimeText: string;
  isVerified: boolean;
  contentExcerpt: string;
  likeCount?: number;
  commentCount?: number;
  viewCount: number;
  authorName?: string;
};

/** 后端返回的评价榜单筛选信息。 */
export type BackendReviewFilterInfo = {
  reviewSubType: number;
  reviewSubTypeName: string;
};

/** 评价热度榜完整 data 层。 */
export type BackendReviewRankingData = {
  rankingInfo: BackendRankingInfo;
  filterInfo: BackendReviewFilterInfo;
  pageInfo: BackendRankingPageInfo;
  list: BackendReviewRankingItem[];
};

// ---------------------------------------------------------------------------
// 前端消费 shape
// ---------------------------------------------------------------------------

/** 前端店铺榜单条目（卡片组件消费）。 */
export type ShopRankingItem = {
  id: string;
  rank: number;
  name: string;
  finalScore: number;
  coverUrl: string;
  isVerified: boolean;
  ratingScore?: number;
  shopTagText?: string;
  addressText?: string;
  perCapitaText?: string;
  reviewCount?: number;
  labels?: string[];
};

/** 店店榜单分页信息（前端消费）。 */
export type ShopRankingPagination = {
  total: number;
  hasMore: boolean;
};

/** 前端评价榜单条目（卡片组件消费）。 */
export type ReviewRankingItem = {
  id: string;
  rank: number;
  storeName: string;
  coverUrl: string;
  finalScore: number;
  timeAgo: string;
  isVerified: boolean;
  summary: string;
  likes: number;
  comments: number;
  views: number;
  authorName?: string;
};

/** 评价榜单分页信息（前端消费）。 */
export type ReviewRankingPagination = {
  total: number;
  hasMore: boolean;
};
