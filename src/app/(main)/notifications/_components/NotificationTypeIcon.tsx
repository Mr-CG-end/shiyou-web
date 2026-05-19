import Image from 'next/image';
import { TYPE_ICON_PATH } from '@/content/mock/notifications';
import type { NotificationType } from '@/content/mock/notifications';

type Props = {
  type: NotificationType;
  className?: string;
};

export function NotificationTypeIcon({ type, className }: Props) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={className}
      height={48}
      src={TYPE_ICON_PATH[type]}
      unoptimized
      width={48}
    />
  );
}
