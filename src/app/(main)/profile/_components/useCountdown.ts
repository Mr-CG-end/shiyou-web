'use client';

import { useCallback, useEffect, useState } from 'react';

function noopCleanup(): void {
  /* no-op cleanup used when the countdown is inactive */
}

/**
 * 简单倒计时：start(seconds) 启动，每秒自减到 0。
 * @returns 当前剩余秒数与启动方法。
 */
export function useCountdown(): { seconds: number; start: (seconds: number) => void } {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) {
      return noopCleanup;
    }
    const timer = window.setInterval(() => {
      setSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [seconds]);

  const start = useCallback((value: number) => {
    setSeconds(value);
  }, []);

  return { seconds, start };
}
