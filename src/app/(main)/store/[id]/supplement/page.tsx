import { getStoreDetail } from '@/libs/api/store-detail';
import { isBackendShopId } from '../store-detail-state';
import { StoreSupplementClient } from './_components/StoreSupplementClient';
import type { StoreSupplementPageStatus } from './_components/StoreSupplementClient';

function resolveSupplementPageStatus(confirmStatus: number | undefined): StoreSupplementPageStatus {
  if (confirmStatus === 3) {
    return 'form';
  }
  if (confirmStatus === 0) {
    return 'auditing';
  }
  return 'notRequired';
}

export default async function StoreSupplementPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  if (!isBackendShopId(id)) {
    return <StoreSupplementClient status="unavailable" storeId={id} />;
  }

  const result = await getStoreDetail(id);

  if (!result.ok) {
    return <StoreSupplementClient status="error" storeId={id} />;
  }

  if (!result.data) {
    return <StoreSupplementClient status="unavailable" storeId={id} />;
  }

  return (
    <StoreSupplementClient
      detail={result.data}
      status={resolveSupplementPageStatus(result.data.confirmStatus)}
      storeId={id}
    />
  );
}
