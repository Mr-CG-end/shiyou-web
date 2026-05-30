'use client';

import type { ReactNode } from 'react';
import { MobilePageHeader } from '@/components/ui/MobilePageHeader';
import { appCopy } from '@/content/copy';

export function ProfileSubpageHeader(props: {
  title: string;
  rightSlot?: ReactNode;
  onBack?: () => void;
}) {
  return (
    <MobilePageHeader
      backLabel={appCopy.profilePage.backLabel}
      onBack={props.onBack}
      rightSlot={props.rightSlot}
      title={props.title}
    />
  );
}
