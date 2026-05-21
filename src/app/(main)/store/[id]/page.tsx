import { getMockStoreDetailById } from '@/content/mock/store-detail';
import { StoreDetailClient } from './_components/StoreDetailClient';
import {
  parseStoreDetailFilters,
  parseStoreDetailSheet,
  parseStoreDetailSort,
  parseStoreDetailStatus,
  parseStoreDetailViewerRole,
  resolveStoreDetailStatus,
  STORE_DETAIL_DEFAULT_SORT,
} from './store-detail-state';

type StoreDetailSearchParams = {
  status?: string | string[];
  viewer?: string | string[];
  sheet?: string | string[];
  sort?: string | string[];
  hasImage?: string | string[];
  verifiedOnly?: string | string[];
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function StoreDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<StoreDetailSearchParams>;
}) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;

  const data = getMockStoreDetailById(id);
  const queryStatus = parseStoreDetailStatus(firstQueryValue(searchParams.status));
  const status = resolveStoreDetailStatus(data, queryStatus);
  const viewerRole = parseStoreDetailViewerRole(firstQueryValue(searchParams.viewer)) ?? 'user';
  const sheet = parseStoreDetailSheet(firstQueryValue(searchParams.sheet));
  const initialSort =
    parseStoreDetailSort(firstQueryValue(searchParams.sort)) ?? STORE_DETAIL_DEFAULT_SORT;
  const initialFilters = parseStoreDetailFilters({
    hasImage: firstQueryValue(searchParams.hasImage),
    verifiedOnly: firstQueryValue(searchParams.verifiedOnly),
  });

  return (
    <StoreDetailClient
      data={data}
      initialFilters={initialFilters}
      initialSheet={sheet}
      initialSort={initialSort}
      initialStatus={status}
      storeId={id}
      viewerRole={viewerRole}
    />
  );
}
