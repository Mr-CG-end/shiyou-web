import { normalizeTabParam } from '@/content/mock/notifications';
import { NotificationsClient } from './NotificationsClient';

export default async function NotificationsPage(props: {
  searchParams?: Promise<{ tab?: string | string[] }>;
}) {
  const searchParams = await props.searchParams;
  const tab = normalizeTabParam(searchParams?.tab);

  return <NotificationsClient initialTab={tab} />;
}
