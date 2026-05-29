'use client';

import { useHideMainBottomNav } from '@/app/(main)/MainLayoutShell';

export function HideBottomNavOnGuideFeast() {
  useHideMainBottomNav(true);
  return null;
}
