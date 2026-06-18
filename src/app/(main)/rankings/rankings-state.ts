type RankingSchoolGateStatus = 'loading' | 'school-required';

export function getRankingSchoolGateStatus({
  isSchoolReady,
  schoolId,
}: {
  isSchoolReady: boolean;
  schoolId: number | undefined;
}): RankingSchoolGateStatus | null {
  if (!isSchoolReady) {
    return 'loading';
  }
  if (schoolId === undefined) {
    return 'school-required';
  }
  return null;
}
