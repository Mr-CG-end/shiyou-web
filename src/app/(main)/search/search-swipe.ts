// 搜索结果「帖子 / 店铺」分栏的手势滑动纯逻辑。
// 触摸事件接线在 useTabSwipe 中，本文件只保留可单测的判定函数与阈值常量。

// 触发切换所需的最小横向位移占容器宽度的比例。
const SWIPE_DISTANCE_RATIO = 0.2;
// 触发切换所需的最小横向速度（px/ms），用于支持「快速轻扫」。
const SWIPE_VELOCITY_THRESHOLD = 0.3;

// 根据本次拖拽的横向位移、容器宽度与速度，算出松手后应停靠到的分栏索引。
// 位移或速度任一过阈即切换；到达边界分栏时保持不动（不越界）。
export function resolveSwipeTarget(args: {
  deltaX: number;
  width: number;
  velocity: number;
  index: number;
  count: number;
}): number {
  const { deltaX, width, velocity, index, count } = args;

  const passedDistance = Math.abs(deltaX) > width * SWIPE_DISTANCE_RATIO;
  const passedVelocity = Math.abs(velocity) > SWIPE_VELOCITY_THRESHOLD;
  if (!(passedDistance || passedVelocity)) {
    return index;
  }

  if (deltaX < 0 && index < count - 1) {
    return index + 1;
  }
  if (deltaX > 0 && index > 0) {
    return index - 1;
  }
  return index;
}
