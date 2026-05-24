import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_DEVICE_STORAGE_KEY,
  buildAuthDeviceId,
  getAuthDeviceId,
  resolveAuthDeviceChannel,
} from './device';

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

describe('auth device id helpers', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    Reflect.set(globalThis, 'window', {
      localStorage: storage,
      navigator: {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Mobile MicroMessenger',
      },
    });
    vi.stubGlobal('crypto', {
      randomUUID: () => '12345678-1234-4234-8234-123456789abc',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('classifies WeChat, mobile browser, and desktop browser user agents', () => {
    expect(resolveAuthDeviceChannel('MicroMessenger iPhone')).toBe('wechat_h5');
    expect(resolveAuthDeviceChannel('Mozilla/5.0 (Linux; Android 14) Mobile Safari')).toBe(
      'mobile_h5',
    );
    expect(resolveAuthDeviceChannel('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(
      'desktop_web',
    );
  });

  it('builds short backend-safe ids with the channel prefix', () => {
    expect(buildAuthDeviceId('desktop_web', 'abcdef1234567890')).toBe('pc_abcdef1234567890');
    expect(buildAuthDeviceId('mobile_h5', 'abcdef1234567890')).toBe('h5_abcdef1234567890');
    expect(buildAuthDeviceId('wechat_h5', 'abcdef1234567890')).toBe('wx_abcdef1234567890');
  });

  it('persists a stable id for repeated auth requests in the same browser', () => {
    expect(getAuthDeviceId()).toBe('wx_1234567812344234');
    expect(getAuthDeviceId()).toBe('wx_1234567812344234');
    expect(storage.getItem(AUTH_DEVICE_STORAGE_KEY)).toBe('wx_1234567812344234');
  });

  it('reuses an existing persisted id instead of changing channels mid-session', () => {
    storage.setItem(AUTH_DEVICE_STORAGE_KEY, 'pc_existing_001');
    expect(getAuthDeviceId()).toBe('pc_existing_001');
  });
});
