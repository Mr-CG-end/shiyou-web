import { appCopy } from '@/content/copy';
import { BrandHeaderBg } from '../../_components/BrandHeaderBg';

export function NotificationsHeader() {
  const copy = appCopy.notificationsPage;

  return (
    <header className="relative overflow-hidden bg-sy-brand-bg pt-[env(safe-area-inset-top)]">
      <BrandHeaderBg />
      <div className="relative z-20 flex flex-col items-start justify-start px-5 pt-6 pb-16">
        <h1 className="text-2xl font-bold text-sy-text">{copy.headerTitle}</h1>
        <p className="mt-1 text-sm text-sy-text-secondary">{copy.headerSubtitle}</p>
      </div>
    </header>
  );
}
