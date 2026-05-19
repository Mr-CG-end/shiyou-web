import { RankingsClient } from './RankingsClient';
import type { RankingType } from './RankingsClient';

function normalizeRankingType(value: string | string[] | undefined): RankingType {
  const current = Array.isArray(value) ? value[0] : value;
  return current === 'review_hot' ? 'review_hot' : 'shop_score';
}

export default async function RankingsPage(props: {
  searchParams?: Promise<{ type?: string | string[] }>;
}) {
  const searchParams = await props.searchParams;

  return <RankingsClient initialRankingType={normalizeRankingType(searchParams?.type)} />;
}
