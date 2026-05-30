'use client';

import type { ReactNode } from 'react';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import { appCopy } from '@/content/copy';

const copy = appCopy.publishReviewPage;

type PublishStepHeaderProps = {
  title: string;
  onBack?: () => void;
  backHref?: string;
  rightSlot?: ReactNode;
};

export function PublishStepHeader({ title, onBack, backHref, rightSlot }: PublishStepHeaderProps) {
  return (
    <MobilePageHeader
      backHref={backHref}
      backLabel={copy.accessibility.stepBackLabel}
      onBack={onBack}
      rightSlot={rightSlot}
      title={title}
    />
  );
}
