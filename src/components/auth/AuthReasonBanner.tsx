'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SyBanner } from '@/components/ui/SyBanner';
import { appCopy } from '@/content/copy';

type AuthReason = 'expired' | 'reset-password';

const REASON_MESSAGES: Record<AuthReason, string> = {
  expired: appCopy.authPage.banner.expired,
  'reset-password': appCopy.authPage.banner.resetPassword,
};

function isAuthReason(value: string | null): value is AuthReason {
  return value === 'expired' || value === 'reset-password';
}

export function AuthReasonBanner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reasonParam = searchParams.get('reason');

  if (!isAuthReason(reasonParam)) {
    return null;
  }

  const handleDismiss = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('reason');
    const query = next.toString();
    router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
  };

  return (
    <div className="px-6 pt-4">
      <SyBanner message={REASON_MESSAGES[reasonParam]} onDismiss={handleDismiss} tone="info" />
    </div>
  );
}
