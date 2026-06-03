import { describe, expect, it } from 'vitest';
import { resolveSwipeTarget } from './search-swipe';

const WIDTH = 300; // 距离阈值 = 300 * 0.2 = 60px

describe('resolveSwipeTarget', () => {
  it('stays on the current tab when there is no movement', () => {
    expect(resolveSwipeTarget({ deltaX: 0, width: WIDTH, velocity: 0, index: 0, count: 2 })).toBe(
      0,
    );
  });

  it('stays when both distance and velocity are below threshold', () => {
    expect(
      resolveSwipeTarget({ deltaX: -40, width: WIDTH, velocity: 0.1, index: 0, count: 2 }),
    ).toBe(0);
  });

  it('advances to the next tab when dragged left past the distance threshold', () => {
    expect(
      resolveSwipeTarget({ deltaX: -100, width: WIDTH, velocity: 0.1, index: 0, count: 2 }),
    ).toBe(1);
  });

  it('returns to the previous tab when dragged right past the distance threshold', () => {
    expect(resolveSwipeTarget({ deltaX: 100, width: WIDTH, velocity: 0, index: 1, count: 2 })).toBe(
      0,
    );
  });

  it('switches on a fast flick even when the distance is short', () => {
    expect(
      resolveSwipeTarget({ deltaX: -20, width: WIDTH, velocity: -0.5, index: 0, count: 2 }),
    ).toBe(1);
  });

  it('does not move past the last tab', () => {
    expect(
      resolveSwipeTarget({ deltaX: -200, width: WIDTH, velocity: -1, index: 1, count: 2 }),
    ).toBe(1);
  });

  it('does not move before the first tab', () => {
    expect(resolveSwipeTarget({ deltaX: 200, width: WIDTH, velocity: 1, index: 0, count: 2 })).toBe(
      0,
    );
  });
});
