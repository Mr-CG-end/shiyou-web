'use client';

import { Button } from 'antd-mobile';
import Image from 'next/image';
import { appCopy } from '@/content/copy';

type Props = {
  onRetry: () => void;
};

export function NotificationsErrorState({ onRetry }: Props) {
  const copy = appCopy.notificationsPage.states.error;

  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <Image
        alt=""
        aria-hidden="true"
        className="mb-4 size-24"
        height={96}
        src="/assets/illustrations/notifications/notification-error-bell.webp"
        width={96}
      />
      <h2 className="text-base font-medium text-sy-text">{copy.title}</h2>
      <p className="mt-2 max-w-[240px] text-sm text-sy-text-secondary">{copy.description}</p>
      <Button className="mt-6" color="primary" onClick={onRetry} shape="rounded" size="middle">
        {copy.action}
      </Button>
    </div>
  );
}
