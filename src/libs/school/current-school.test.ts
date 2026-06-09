import { describe, expect, it } from 'vitest';
import {
  clearCurrentSchoolPreference,
  readCurrentSchoolPreference,
  saveCurrentSchoolPreference,
} from './current-school';

class MemoryStorage implements Pick<Storage, 'getItem' | 'removeItem' | 'setItem'> {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('current school preference storage', () => {
  it('persists the current school id and display name without coordinates', () => {
    const storage = new MemoryStorage();

    saveCurrentSchoolPreference(storage, {
      mode: 'auto',
      schoolId: 4,
      schoolName: '河南医药大学',
      campusName: '主校区',
      updatedAt: 1_788_888_888_888,
    });

    expect(readCurrentSchoolPreference(storage)).toEqual({
      mode: 'auto',
      schoolId: 4,
      schoolName: '河南医药大学',
      campusName: '主校区',
      updatedAt: 1_788_888_888_888,
    });
    expect(storage.getItem('shiyou.current-school')).not.toContain('latitude');
    expect(storage.getItem('shiyou.current-school')).not.toContain('longitude');
  });

  it('falls back to null for malformed persisted values', () => {
    const storage = new MemoryStorage();
    storage.setItem('shiyou.current-school', '{bad json');

    expect(readCurrentSchoolPreference(storage)).toBeNull();
  });

  it('falls back to null when required fields are invalid', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'shiyou.current-school',
      JSON.stringify({
        mode: 'manual',
        schoolId: '4',
        schoolName: '河南医药大学',
        updatedAt: 1_788_888_888_888,
      }),
    );

    expect(readCurrentSchoolPreference(storage)).toBeNull();
  });

  it('clears the persisted current school preference', () => {
    const storage = new MemoryStorage();
    saveCurrentSchoolPreference(storage, {
      mode: 'manual',
      schoolId: 2,
      schoolName: '新乡学院',
      updatedAt: 1_788_888_888_888,
    });

    clearCurrentSchoolPreference(storage);

    expect(readCurrentSchoolPreference(storage)).toBeNull();
  });
});
