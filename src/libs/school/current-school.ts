const CURRENT_SCHOOL_STORAGE_KEY = 'shiyou.current-school';

export type CurrentSchoolPreference = {
  mode: 'auto' | 'manual';
  schoolId: number;
  schoolName: string;
  campusName?: string;
  updatedAt: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isCurrentSchoolPreference(value: unknown): value is CurrentSchoolPreference {
  return (
    isRecord(value) &&
    (value.mode === 'auto' || value.mode === 'manual') &&
    typeof value.schoolId === 'number' &&
    Number.isInteger(value.schoolId) &&
    value.schoolId > 0 &&
    typeof value.schoolName === 'string' &&
    value.schoolName.trim().length > 0 &&
    (value.campusName === undefined || typeof value.campusName === 'string') &&
    typeof value.updatedAt === 'number' &&
    Number.isFinite(value.updatedAt)
  );
}

export function readCurrentSchoolPreference(
  storage: Pick<Storage, 'getItem'>,
): CurrentSchoolPreference | null {
  const raw = storage.getItem(CURRENT_SCHOOL_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isCurrentSchoolPreference(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCurrentSchoolPreference(
  storage: Pick<Storage, 'setItem'>,
  value: CurrentSchoolPreference,
): void {
  storage.setItem(CURRENT_SCHOOL_STORAGE_KEY, JSON.stringify(value));
}

export function clearCurrentSchoolPreference(storage: Pick<Storage, 'removeItem'>): void {
  storage.removeItem(CURRENT_SCHOOL_STORAGE_KEY);
}
