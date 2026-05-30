'use client';

import { NavBar } from 'antd-mobile';
import type { ReactNode } from 'react';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage;

type PublishStepHeaderProps = {
  title: string;
  onBack?: () => void;
  backHref?: string;
  rightSlot?: ReactNode;
};

export function PublishStepHeader({ title, onBack, backHref, rightSlot }: PublishStepHeaderProps) {
  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (backHref) {
      window.location.assign(backHref);
    }
  };

  return (
    <div className="sticky top-0 z-50 bg-sy-bg-card/90 backdrop-blur-md">
      <NavBar
        back={<span aria-label={copy.accessibility.stepBackLabel}>{copy.backLabel}</span>}
        className="font-bold text-sy-text"
        onBack={handleBack}
        right={rightSlot}
      >
        {title}
      </NavBar>
    </div>
  );
}
