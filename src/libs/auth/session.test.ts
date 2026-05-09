import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AuthSession } from '@/types/auth';
import { SESSION_STORAGE_KEY, clearSession, getSession, setSession } from './session';

const sample: AuthSession = {
  token: 'mock.token.xyz',
  user: { id: 'u_001', phone: '13800000000', nickname: '食友测试' },
  issuedAt: 1_700_000_000_000,
};

class MemoryStorage {
  readonly store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

describe('session storage helpers', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    Reflect.set(globalThis, 'window', { localStorage: storage });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('returns null when no session is stored', () => {
    expect(getSession()).toBeNull();
  });

  it('persists and retrieves a valid session', () => {
    setSession(sample);
    expect(getSession()).toEqual(sample);
  });

  it('removes the session via clearSession', () => {
    setSession(sample);
    clearSession();
    expect(getSession()).toBeNull();
  });

  it('returns null when the stored value is malformed JSON', () => {
    storage.setItem(SESSION_STORAGE_KEY, '{not json');
    expect(getSession()).toBeNull();
  });

  it('returns null when the stored shape is invalid', () => {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 1 }));
    expect(getSession()).toBeNull();
  });
});

describe('session storage helpers without window', () => {
  beforeEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('returns null when window is not available', () => {
    expect(getSession()).toBeNull();
  });

  it('does not throw when persisting without window', () => {
    expect(() => {
      setSession(sample);
    }).not.toThrow();
  });

  it('does not throw when clearing without window', () => {
    expect(() => {
      clearSession();
    }).not.toThrow();
  });
});
