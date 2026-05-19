import Image from 'next/image';
import { appCopy } from '@/content/copy';

type Props = {
  variant?: 'global' | 'tab';
};

export function NotificationsEmpty({ variant = 'global' }: Props) {
  const states = appCopy.notificationsPage.states;
  const copy = variant === 'tab' ? states.tabEmpty : states.empty;

  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <Image
        alt=""
        aria-hidden="true"
        className="mb-4 size-24"
        height={96}
        src="/assets/illustrations/notifications/notification-empty-bell.webp"
        width={96}
      />
      <h2 className="text-base font-medium text-sy-text">{copy.title}</h2>
      <p className="mt-2 max-w-[240px] text-sm text-sy-text-secondary">{copy.description}</p>
    </div>
  );
}
