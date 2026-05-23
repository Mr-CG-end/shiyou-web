import { appCopy } from '@/content/copy';
import type { RankingFilterKey, RankingFilterState } from './_components/RankingFilterSheet';
import { RankingsClient } from './RankingsClient';
import type { RankingType, ReviewSubType } from './RankingsClient';

type SearchParamValue = string | string[] | undefined;
type RankingsSearchParams = Record<string, SearchParamValue>;

const filterCopy = appCopy.rankingPage.filter;
const FILTER_QUERY_PARAMS: Record<RankingFilterKey, string> = {
  category: 'category',
  tags: 'tags',
  price: 'price',
  school: 'school',
  scope: 'scope',
  type: 'campusType',
};

function readSearchParam(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeRankingType(value: SearchParamValue): RankingType {
  const current = Array.isArray(value) ? value[0] : value;
  return current === 'shop_score' ? 'shop_score' : 'review_hot';
}

function normalizeReviewSubType(value: SearchParamValue): ReviewSubType {
  const current = readSearchParam(value);
  return current === 'weekly_selected' ? 'weekly_selected' : 'hot_all';
}

function normalizeFilterValue(key: RankingFilterKey, value: SearchParamValue) {
  const current = readSearchParam(value);
  if (current && filterCopy.options[key].includes(current)) {
    return current;
  }
  return filterCopy.allOption;
}

function normalizeFilters(searchParams?: RankingsSearchParams): RankingFilterState {
  return {
    category: normalizeFilterValue('category', searchParams?.[FILTER_QUERY_PARAMS.category]),
    tags: normalizeFilterValue('tags', searchParams?.[FILTER_QUERY_PARAMS.tags]),
    price: normalizeFilterValue('price', searchParams?.[FILTER_QUERY_PARAMS.price]),
    school: normalizeFilterValue('school', searchParams?.[FILTER_QUERY_PARAMS.school]),
    scope: normalizeFilterValue('scope', searchParams?.[FILTER_QUERY_PARAMS.scope]),
    type: normalizeFilterValue('type', searchParams?.[FILTER_QUERY_PARAMS.type]),
  };
}

export default async function RankingsPage(props: {
  searchParams?: Promise<RankingsSearchParams>;
}) {
  const searchParams = await props.searchParams;

  return (
    <RankingsClient
      initialFilters={normalizeFilters(searchParams)}
      initialRankingType={normalizeRankingType(searchParams?.type)}
      initialReviewSubType={normalizeReviewSubType(searchParams?.subType)}
    />
  );
}
