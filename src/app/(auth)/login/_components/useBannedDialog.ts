'use client';

import { useState } from 'react';
import type { AuthError } from '@/types/auth';

export type BannedInfo = {
  reason?: string;
  until?: string;
};

type UseBannedDialogResult = {
  bannedInfo: BannedInfo | null;
  showBannedFromError: (error: AuthError) => void;
  closeBannedDialog: () => void;
};

/**
 * Local UI state for the account-banned dialog shared by both auth forms.
 * Exposes a typed `bannedInfo` plus open/close helpers so callers don't have
 * to repeat the same `useState<BannedInfo | null>` plus AuthError extraction
 * logic in every form.
 * @returns Banned dialog state and helpers.
 */
export function useBannedDialog(): UseBannedDialogResult {
  const [bannedInfo, setBannedInfo] = useState<BannedInfo | null>(null);

  const showBannedFromError = (error: AuthError) => {
    setBannedInfo({ reason: error.bannedReason, until: error.bannedUntil });
  };

  const closeBannedDialog = () => {
    setBannedInfo(null);
  };

  return {
    bannedInfo,
    showBannedFromError,
    closeBannedDialog,
  };
}
