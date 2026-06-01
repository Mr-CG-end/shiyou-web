'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { SyDialog } from '@/components/ui/SyDialog';

/**
 * 评价卡互动按钮（点赞 / 评论）的登录引导守卫。
 * 针对未登录状态，点击后显示优雅的登录引导弹窗 SyDialog，提供自主去登录的入口。
 *
 * @returns notifyLoginRequired 触发弹窗显示的方法。
 * @returns dialogElement 渲染在交互卡片组件底部的弹窗 JSX element。
 */
export function useReviewInteractionGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const notifyLoginRequired = () => {
    setIsOpen(true);
  };

  const handleLogin = () => {
    setIsOpen(false);
    const redirect = encodeURIComponent(pathname || '/');
    router.push(`/login?redirect=${redirect}`);
  };

  const dialogElement = (
    <SyDialog
      open={isOpen}
      onClose={() => setIsOpen(false)}
      title={appCopy.reviewDetailPage.modals.loginRequired.title}
      description={appCopy.reviewDetailPage.modals.loginRequired.description}
      primaryAction={{
        label: appCopy.reviewDetailPage.modals.loginRequired.confirm,
        onClick: handleLogin,
      }}
      secondaryAction={{
        label: appCopy.reviewDetailPage.modals.loginRequired.cancel,
        onClick: () => setIsOpen(false),
      }}
    />
  );

  return { notifyLoginRequired, dialogElement };
}
