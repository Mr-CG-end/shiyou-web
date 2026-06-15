import { appCopy } from '@/content/copy';
import { BrandHeaderBg } from '../../_components/BrandHeaderBg';

export function RankingsHeader() {
  return (
    <header className="relative overflow-hidden bg-sy-brand-bg pt-[env(safe-area-inset-top)]">
      <BrandHeaderBg alt={appCopy.rankingPage.brandHeaderImageAlt} />
      <div className="relative z-20 flex items-center justify-center px-5 pt-5 pb-16">
        <h1 className="text-lg font-bold text-sy-text">{appCopy.rankingPage.title}</h1>
      </div>
    </header>
  );
}
