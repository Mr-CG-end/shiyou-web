export const QUERY_STALE_TIME = {
  comments: 30 * 1000,
  homeFeed: 60 * 1000,
  // 榜单是后端定时任务算出的慢变数据（按日重算），首页预览缓存久一些、不随信息流刷新重拉。
  homeRankings: 5 * 60 * 1000,
  profileList: 60 * 1000,
  reviewDetail: 2 * 60 * 1000,
  searchResults: 60 * 1000,
  storeReviews: 60 * 1000,
} as const;
