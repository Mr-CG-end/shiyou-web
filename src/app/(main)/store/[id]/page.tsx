import { appCopy } from '@/content/copy';
import { ComingSoonScreen } from '../../_components/ComingSoonScreen';

export default async function StoreDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <ComingSoonScreen
      descriptionOverride={appCopy.comingSoon.storeDetail.descriptionTemplate(id)}
      tabKey="storeDetail"
    />
  );
}
