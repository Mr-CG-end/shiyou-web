import { describe, expect, it } from 'vitest';
import { getRankingSchoolGateStatus } from './rankings-state';

describe('getRankingSchoolGateStatus', () => {
  it('returns loading before the school preference is ready', () => {
    expect(
      getRankingSchoolGateStatus({
        isSchoolReady: false,
        schoolId: undefined,
      }),
    ).toBe('loading');
  });

  it('returns school-required when no school is selected', () => {
    expect(
      getRankingSchoolGateStatus({
        isSchoolReady: true,
        schoolId: undefined,
      }),
    ).toBe('school-required');
  });

  it('allows ranking requests when a school is selected', () => {
    expect(
      getRankingSchoolGateStatus({
        isSchoolReady: true,
        schoolId: 4,
      }),
    ).toBeNull();
  });
});
