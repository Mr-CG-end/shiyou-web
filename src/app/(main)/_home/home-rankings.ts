'use client';

import { skipToken, useQuery } from '@tanstack/react-query';
import { appCopy } from '@/content/copy';
import { getReviewRankings, getShopRankings } from '@/libs/api/rankings';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import type { RankedReview, RankedStore } from '@/types/home';
import type { ReviewRankingItem, ShopRankingItem } from '@/types/ranking';
import { useCurrentSchool } from '../_school/CurrentSchoolContext';

// 首页榜单仅预览 top-3。
const HOME_RANKING_PREVIEW_SIZE = 3;
// 首页评价热度榜展示近 30 天数据。
const HOME_REVIEW_RANKING_PERIOD_TYPE = '30d';
const DEFAULT_STORE_COVER = '/assets/defaults/default-store-cover.webp';
const DEFAULT_REVIEW_COVER = '/assets/defaults/default-review-cover.webp';

// perCapitaText 形如「20/人」，RankedStore.pricePerPerson 需要原始数字串交给 priceTemplate 包成「¥20/人」。
function extractPriceDigits(text: string | undefined): string {
  return text?.match(/\d+(?:\.\d+)?/)?.[0] ?? '';
}

export function mapShopRankingToRankedStore(item: ShopRankingItem): RankedStore {
  return {
    id: item.id,
    rank: item.rank,
    name: item.name,
    thumb: item.coverUrl.length > 0 ? item.coverUrl : DEFAULT_STORE_COVER,
    // 后端店铺评分榜的 score 即评分；ratingScore 缺省时用 finalScore 兜底。
    rating: item.ratingScore ?? item.finalScore,
    pricePerPerson: extractPriceDigits(item.perCapitaText),
  };
}

export function mapReviewRankingToRankedReview(item: ReviewRankingItem): RankedReview {
  return {
    id: item.id,
    rank: item.rank,
    title: item.storeName,
    authorName: item.authorName ?? appCopy.homePage.feed.anonymousAuthor,
    // 评价热度榜使用评价封面图，若为空则用默认封面兜底。
    coverImage: item.coverUrl.length > 0 ? item.coverUrl : DEFAULT_REVIEW_COVER,
    description: item.summary,
    likeCount: item.likes,
  };
}

type HomeRankingsView = {
  rankedStores: RankedStore[];
  rankedReviews: RankedReview[];
  isStoresLoading: boolean;
  isReviewsLoading: boolean;
  storesError: string | null;
  reviewsError: string | null;
};

/**
 * 首页榜单数据源：店铺评分榜 + 评价热度榜各取 top-3。
 *
 * 用独立的 react-query 查询、较长 staleTime 缓存，与首页信息流解耦——下拉刷新 / 触底翻页 /
 * 切换分类都不会重复拉榜单（榜单是后端定时任务算出的慢变数据）。两张卡片各自独立的
 * loading / error，互不影响。
 * @returns 首页榜单视图模型。
 */
export function useHomeRankings(): HomeRankingsView {
  const { currentSchool, isSchoolReady } = useCurrentSchool();
  const schoolId = currentSchool?.schoolId;
  const storesQuery = useQuery({
    queryFn:
      schoolId === undefined
        ? skipToken
        : async () => {
            const rankings = await getShopRankings({
              periodType: '30d',
              schoolId,
              size: HOME_RANKING_PREVIEW_SIZE,
            });
            return rankings;
          },
    queryKey: queryKeys.homeShopRankings(schoolId ?? null, '30d', HOME_RANKING_PREVIEW_SIZE),
    staleTime: QUERY_STALE_TIME.homeRankings,
  });
  const reviewsQuery = useQuery({
    queryFn:
      schoolId === undefined
        ? skipToken
        : async () => {
            const rankings = await getReviewRankings({
              periodType: HOME_REVIEW_RANKING_PERIOD_TYPE,
              schoolId,
              size: HOME_RANKING_PREVIEW_SIZE,
            });
            return rankings;
          },
    queryKey: queryKeys.homeReviewRankings(
      schoolId ?? null,
      HOME_REVIEW_RANKING_PERIOD_TYPE,
      HOME_RANKING_PREVIEW_SIZE,
    ),
    staleTime: QUERY_STALE_TIME.homeRankings,
  });

  const storesResult = storesQuery.data;
  const reviewsResult = reviewsQuery.data;

  return {
    rankedStores:
      storesResult?.ok === true ? storesResult.data.items.map(mapShopRankingToRankedStore) : [],
    rankedReviews:
      reviewsResult?.ok === true
        ? reviewsResult.data.items.map(mapReviewRankingToRankedReview)
        : [],
    isStoresLoading: !isSchoolReady || storesQuery.isLoading,
    isReviewsLoading: !isSchoolReady || reviewsQuery.isLoading,
    storesError: storesResult && !storesResult.ok ? storesResult.error.message : null,
    reviewsError: reviewsResult && !reviewsResult.ok ? reviewsResult.error.message : null,
  };
}
