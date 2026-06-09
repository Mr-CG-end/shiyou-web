/**
 * 首页类型契约模块（Home_Types_Module）。
 *
 * 本模块为首页快照、榜单、信息流、定位状态与分页的「单一事实来源」。`HomePageClient`
 * 与 `getHomeSnapshot` adapter 必须共享下列类型，不允许在调用方再次声明等价形状或扩展字段。
 *
 * 边界约束：本模块承载首页请求所需的用户定位、当前学校、分类与分页字段。
 */

export type RankedStore = {
  id: string;
  rank: number;
  name: string;
  thumb: string;
  rating: number;
  /** 已渲染好的「价格字符串」,如 "23"。 */
  pricePerPerson: string;
};

export type RankedReview = {
  id: string;
  rank: number;
  title: string;
  authorName: string;
  coverImage: string;
  description: string;
  likeCount: number;
};

/**
 * 首页推荐评价的分类键。
 *
 * - `overall` 是聚合视图的虚拟分类,只用于首页状态与展示分类 chip,不会出现在
 *   `ReviewFeedItem.categoryKey` 上。
 * - 其余 4 项是非聚合的具体分类。
 */
export type ReviewCategoryKey =
  | 'overall'
  | 'canteen'
  | 'campus-shop'
  | 'off-campus-shop'
  | 'delivery';

export type ReviewCategory = {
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
  interactionState?: 'none' | 'liked';
  storeName: string;
  storeType: string;
  storeThumb: string;
  verified: boolean;
  rating: number;
  pricePerPerson: string;
  body: string;
  images: ReviewFeedImage[];
  author: ReviewFeedAuthor;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  keyTags: string[];
  /**
   * 信息流条目所属的具体分类。
   * `'overall'` 是聚合视图的虚拟分类,不会出现在条目自身上。
   */
  categoryKey: Exclude<ReviewCategoryKey, 'overall'>;
};

/**
 * 首页快照的「坐标来源」回执标识。
 *
 * - `'located'`:本次响应使用了请求中提供的合法坐标。
 * - `'default'`:本次响应使用了默认位置(请求中未提供坐标或坐标非法)。
 *
 * 仅作为 adapter 给页面的坐标状态回执字段,不参与任何排序或推荐逻辑。
 */
export type HomeSnapshotLocationStatus = 'located' | 'default';

/**
 * 首页快照请求入参形状。
 *
 * 全部字段均为可选;adapter 会对每个字段做清洗后再决定是否写入实际 HTTP body。
 */
export type HomeSnapshotQuery = {
  /** 必须为有限 `number`(非 `NaN`、非 `±Infinity`);否则视为缺失,在 body 中省略。 */
  latitude?: number;
  /** 必须为有限 `number`;否则视为缺失,在 body 中省略。 */
  longitude?: number;
  /** 当前学校 ID。必须是正整数;否则视为缺失,在 query 中省略。 */
  schoolId?: number;
  /** 首页筛选状态。非 `overall` 分类会映射为后端 `internal_shop_type` 查询参数。 */
  dishCategory?: ReviewCategoryKey;
  /** 必须是 `Number.isInteger(page) && page >= 1` 的整数;否则使用默认值 `1`。 */
  page?: number;
  /** 必须是 `Number.isInteger(pageSize) && 1 <= pageSize <= 20` 的整数;否则使用默认值 `20`。 */
  pageSize?: number;
};

/**
 * 首页快照响应中的分页元信息。
 *
 * 不变量:`hasMore === (page * pageSize < total)`(由 mock route 与后端共同维持)。
 */
export type HomePagination = {
  /** 1-based 当前页码。 */
  page: number;
  /** 当前实际生效的 page size(mock 上限 20)。 */
  pageSize: number;
  /** 当前分类下符合条件的全部条目数。 */
  total: number;
  /** `page * pageSize < total` 时为 `true`。 */
  hasMore: boolean;
};

/**
 * 首页快照响应的业务数据形状(envelope.data 经 adapter 映射后的结果)。
 */
export type HomeSnapshotResponse = {
  locationStatus: HomeSnapshotLocationStatus;
  rankedStores: RankedStore[];
  rankedReviews: RankedReview[];
  feedItems: ReviewFeedItem[];
  pagination: HomePagination;
};
