'use client';

import { useEffect, useRef } from 'react';
import { resolveSwipeTarget } from './search-swipe';

const SWIPE_TRANSITION = 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)';
// 方向锁定阈值：横/纵位移超过该值才判定手势方向，避免误吞轻点。
const DIRECTION_LOCK_PX = 10;
// 拖到首/末分栏之外时的橡皮筋阻尼。
const EDGE_RESISTANCE = 0.3;

function noopCleanup(): void {
  /* no-op cleanup used when swipe listeners are inactive */
}

// 让一组横向排列的面板支持手指拖拽切换（帖子 ⇄ 店铺）：
// - 仅当横向位移占优时才接管手势并阻止纵向滚动，纵向滑动照常滚页面。
// - 拖拽期间直接操作 DOM transform（不触发 React 重渲染），松手按位移/速度吸附。
// - 轻点不产生位移，不会被拦截，卡片点击 / 图片预览照常工作。
export function useTabSwipe(options: {
  index: number;
  count: number;
  enabled: boolean;
  onChange: (nextIndex: number) => void;
}) {
  const { index, count, enabled, onChange } = options;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const indexRef = useRef(index);
  const onChangeRef = useRef(onChange);
  indexRef.current = index;
  onChangeRef.current = onChange;

  // 停靠到当前分栏：点 Tab、滑动提交、结果区首次出现时都经由此对齐位置。
  useEffect(() => {
    const track = trackRef.current;
    const container = containerRef.current;
    if (!track || !container) {
      return;
    }
    track.style.transition = SWIPE_TRANSITION;
    track.style.transform = `translateX(-${index * container.clientWidth}px)`;
  }, [index, enabled]);

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track || !enabled) {
      return noopCleanup;
    }

    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastX = 0;
    let lastTime = 0;
    let decided = false;
    let dragging = false;

    const handleStart = (event: TouchEvent) => {
      const [touch] = event.touches;
      if (event.touches.length !== 1 || !touch) {
        return;
      }
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = event.timeStamp;
      lastX = startX;
      lastTime = startTime;
      decided = false;
      dragging = false;
    };

    const handleMove = (event: TouchEvent) => {
      const [touch] = event.touches;
      if (event.touches.length !== 1 || !touch) {
        return;
      }
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      if (!decided) {
        if (Math.abs(deltaX) < DIRECTION_LOCK_PX && Math.abs(deltaY) < DIRECTION_LOCK_PX) {
          return;
        }
        decided = true;
        dragging = Math.abs(deltaX) > Math.abs(deltaY);
        if (dragging) {
          track.style.transition = 'none';
        }
      }

      if (!dragging) {
        return;
      }
      // 横向拖拽期间阻止页面纵向滚动（监听以 passive:false 注册）。
      event.preventDefault();

      const width = container.clientWidth;
      const base = -indexRef.current * width;
      const min = -(count - 1) * width;
      const max = 0;
      let next = base + deltaX;
      if (next > max) {
        next = max + (next - max) * EDGE_RESISTANCE;
      } else if (next < min) {
        next = min + (next - min) * EDGE_RESISTANCE;
      }
      track.style.transform = `translateX(${next}px)`;
      lastX = touch.clientX;
      lastTime = event.timeStamp;
    };

    const handleEnd = () => {
      if (!dragging) {
        return;
      }
      dragging = false;
      decided = false;

      const width = container.clientWidth;
      const deltaX = lastX - startX;
      const elapsed = Math.max(1, lastTime - startTime);
      const target = resolveSwipeTarget({
        deltaX,
        width,
        velocity: deltaX / elapsed,
        index: indexRef.current,
        count,
      });

      track.style.transition = SWIPE_TRANSITION;
      track.style.transform = `translateX(-${target * width}px)`;
      if (target !== indexRef.current) {
        onChangeRef.current(target);
      }
    };

    container.addEventListener('touchstart', handleStart, { passive: true });
    container.addEventListener('touchmove', handleMove, { passive: false });
    container.addEventListener('touchend', handleEnd, { passive: true });
    container.addEventListener('touchcancel', handleEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleStart);
      container.removeEventListener('touchmove', handleMove);
      container.removeEventListener('touchend', handleEnd);
      container.removeEventListener('touchcancel', handleEnd);
    };
  }, [count, enabled]);

  return { containerRef, trackRef };
}
