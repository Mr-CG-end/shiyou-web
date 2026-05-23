'use client';

import { Toast } from 'antd-mobile';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { appCopy } from '@/content/copy';

const REDIRECT_DELAY_MS = 1200;

/**
 * 评价卡互动按钮（点赞 / 评论 / 收藏）的最小登录引导占位。
 * 真登录态接入后，按 useAuthSession 判断未登录走当前逻辑，已登录走真实业务。
 *
 * @returns notifyLoginRequired 触发未登录引导：Toast 提示后按当前路径跳转登录页。
 */
export function useReviewInteractionGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    },
    [],
  );

  const notifyLoginRequired = () => {
    if (timerRef.current !== null) {
      // 已在引导流程中，避免连点叠加 Toast 与多次跳转
      return;
    }
    Toast.show({
      content: appCopy.reviewInteraction.loginRequiredToast,
      icon: 'fail',
      duration: REDIRECT_DELAY_MS,
    });
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const redirect = encodeURIComponent(pathname || '/');
      router.push(`/login?redirect=${redirect}`);
    }, REDIRECT_DELAY_MS);
  };

  return { notifyLoginRequired };
}
