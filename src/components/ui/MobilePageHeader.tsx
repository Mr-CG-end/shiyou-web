'use client';

import { NavBar } from 'antd-mobile';
import { ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';

type NavBarCssVariables = CSSProperties & {
  '--border-bottom': string;
  '--height': string;
};

const navBarStyle: NavBarCssVariables = {
  '--border-bottom': '1px solid var(--sy-color-border)',
  '--height': '56px',
};

type MobilePageHeaderProps = {
  title: ReactNode;
  backLabel: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
};

export function MobilePageHeader({
  title,
  backLabel,
  backHref,
  onBack,
  rightSlot,
}: MobilePageHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (backHref) {
      window.location.assign(backHref);
      return;
    }

    router.back();
  };

  return (
    <div className="sticky top-0 z-50 bg-sy-bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <NavBar
        back=""
        backIcon={
          <span
            aria-label={backLabel}
            className="inline-flex size-9 items-center justify-center rounded-sy-full text-sy-text transition-colors active:bg-sy-primary-light"
            role="img"
          >
            <ChevronLeft aria-hidden="true" className="size-6" strokeWidth={1.9} />
          </span>
        }
        className="font-bold text-sy-text"
        onBack={handleBack}
        right={rightSlot}
        style={navBarStyle}
      >
        {title}
      </NavBar>
    </div>
  );
}
