import { getMockStoreDetailById } from '@/content/mock/store-detail';
import { StoreDetailClient } from './_components/StoreDetailClient';
import {
  parseStoreDetailSheet,
  parseStoreDetailStatus,
  parseStoreDetailViewerRole,
  resolveStoreDetailStatus,
} from './store-detail-state';

type StoreDetailSearchParams = {
  status?: string | string[];
  viewer?: string | string[];
  sheet?: string | string[];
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

  return (
    <StoreDetailClient
      data={data}
      initialSheet={sheet}
      initialStatus={status}
      storeId={id}
      viewerRole={viewerRole}
    />
  );
}
