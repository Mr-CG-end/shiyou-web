import { describe, expect, it } from 'vitest';
import { getMockSearchStatus } from './search-state';

describe('getMockSearchStatus', () => {
  it('keeps the empty result state for the empty mock keyword', () => {
    expect(getMockSearchStatus('empty')).toBe('empty');
  });

  it('keeps the error state for the error mock keyword', () => {
    expect(getMockSearchStatus('error')).toBe('error');
  });

  it('returns normal for non-special keywords', () => {
    expect(getMockSearchStatus('番茄肥牛饭')).toBe('normal');
  });
});
