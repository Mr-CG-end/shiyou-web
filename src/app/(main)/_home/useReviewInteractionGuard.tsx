'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { SyDialog } from '@/components/ui/SyDialog';
import { appCopy } from '@/content/copy';
import { getSession } from '@/libs/auth/session';

/**
 * 评价卡互动按钮（点赞 / 评论）的登录引导守卫。
 * 针对已登录状态，直接放行执行业务 action；针对未登录状态，显示优雅的登录引导弹窗 SyDialog。
 *
 * @returns 登录守卫回调、弹窗元素与当前路由实例。
 */
export function useReviewInteractionGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const notifyLoginRequired = (action: () => void) => {
    if (getSession() !== null) {
      action();
      return;
    }
    setIsOpen(true);
  };

  const dialogElement = (
    <SyDialog
      open={isOpen}
      onClose={() => {
        setIsOpen(false);
      }}
      title={appCopy.reviewDetailPage.modals.loginRequired.title}
      description={appCopy.reviewDetailPage.modals.loginRequired.description}
      primaryAction={{
        label: appCopy.reviewDetailPage.modals.loginRequired.confirm,
        onClick: () => {
          setIsOpen(false);
          const redirect = encodeURIComponent(pathname || '/');
          router.push(`/login?redirect=${redirect}`);
        },
      }}
      secondaryAction={{
        label: appCopy.reviewDetailPage.modals.loginRequired.cancel,
        onClick: () => {
          setIsOpen(false);
        },
      }}
    />
  );

  return { notifyLoginRequired, dialogElement, router };
}
