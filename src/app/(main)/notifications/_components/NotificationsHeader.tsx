import Image from 'next/image';
import { appCopy } from '@/content/copy';

export function NotificationsHeader() {
  const copy = appCopy.notificationsPage;

  return (
    <header className="relative w-full overflow-hidden">
      <Image
        alt=""
        aria-hidden="true"
        className="h-44 w-full object-cover"
        height={352}
        priority
        src="/assets/illustrations/notifications/notification-header-bg.webp"
        width={780}
      />
      <div className="absolute inset-0 flex flex-col items-start justify-start px-5 pt-6">
        <h1 className="text-2xl font-bold text-sy-text">{copy.headerTitle}</h1>
        <p className="mt-1 text-sm text-sy-text-secondary">{copy.headerSubtitle}</p>
      </div>
    </header>
  );
}
