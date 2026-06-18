import { describe, expect, it } from 'vitest';
import { appCopy } from './copy';

describe('ranking copy', () => {
  it('describes the all-period shop ranking as an all-time ranking', () => {
    expect(appCopy.rankingPage.subTabs.shopAll).toBe('全部时间');
  });
});
