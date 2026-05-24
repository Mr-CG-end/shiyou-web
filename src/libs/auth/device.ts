export type AuthDeviceChannel = 'wechat_h5' | 'mobile_h5' | 'desktop_web';

export const AUTH_DEVICE_STORAGE_KEY = 'shiyou.auth.device_id';

const DEVICE_PREFIX: Record<AuthDeviceChannel, string> = {
  desktop_web: 'pc',
  mobile_h5: 'h5',
  wechat_h5: 'wx',
};

function isValidDeviceId(value: string): boolean {
  return /^[A-Za-z0-9_-]{3,96}$/.test(value);
}

function randomSuffix(): string {
  const cryptoValue = globalThis.crypto?.randomUUID?.();
  if (cryptoValue) {
    return cryptoValue.replaceAll('-', '').slice(0, 16);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.slice(0, 16);
}

export function resolveAuthDeviceChannel(userAgent: string): AuthDeviceChannel {
  const normalized = userAgent.toLowerCase();
  if (normalized.includes('micromessenger')) {
    return 'wechat_h5';
  }
  if (/android|iphone|ipad|ipod|mobile/.test(normalized)) {
    return 'mobile_h5';
  }
  return 'desktop_web';
}

export function buildAuthDeviceId(channel: AuthDeviceChannel, suffix: string): string {
  const safeSuffix = suffix.replaceAll(/[^A-Za-z0-9_-]/g, '').slice(0, 32);
  return `${DEVICE_PREFIX[channel]}_${safeSuffix || randomSuffix()}`;
}

export function getAuthDeviceId(): string {
  const fallbackChannel: AuthDeviceChannel = 'desktop_web';
  if (typeof window === 'undefined') {
    return buildAuthDeviceId(fallbackChannel, randomSuffix());
  }

  const stored = window.localStorage.getItem(AUTH_DEVICE_STORAGE_KEY);
  if (stored && isValidDeviceId(stored)) {
    return stored;
  }

  const channel = resolveAuthDeviceChannel(window.navigator.userAgent);
  const deviceId = buildAuthDeviceId(channel, randomSuffix());
  window.localStorage.setItem(AUTH_DEVICE_STORAGE_KEY, deviceId);
  return deviceId;
}
