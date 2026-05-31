import { RankingsClient } from './RankingsClient';
import type { RankingType, ReviewSubType } from './RankingsClient';

type SearchParamValue = string | string[] | undefined;
type RankingsSearchParams = Record<string, SearchParamValue>;

function normalizeRankingType(value: SearchParamValue): RankingType {
  const current = Array.isArray(value) ? value[0] : value;
  return current === 'shop_score' ? 'shop_score' : 'review_hot';
}

function normalizeReviewSubType(value: SearchParamValue): ReviewSubType {
  const current = Array.isArray(value) ? value[0] : value;
  return current === 'weekly_selected' ? 'weekly_selected' : 'hot_all';
}

export default async function RankingsPage(props: {
  searchParams?: Promise<RankingsSearchParams>;
}) {
  const searchParams = await props.searchParams;

  return (
    <RankingsClient
      initialRankingType={normalizeRankingType(searchParams?.type)}
      initialReviewSubType={normalizeReviewSubType(searchParams?.subType)}
    />
  );
}
