'use client';

import { useCallback, useEffect, useState } from 'react';

/** 简单倒计时：start(seconds) 启动，每秒自减到 0。 */
export function useCountdown(): { seconds: number; start: (seconds: number) => void } {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) {
      return;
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
