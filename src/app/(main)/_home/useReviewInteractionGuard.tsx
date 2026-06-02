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
 * @returns notifyLoginRequired 接收真实业务回调，并在未登录时显示弹窗拦截。
 * @returns dialogElement 渲染在交互卡片组件底部的弹窗 JSX element。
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
