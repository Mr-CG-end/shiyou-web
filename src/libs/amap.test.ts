import { describe, expect, it } from 'vitest';
import { resolveAmapConfig } from './amap';

describe('resolveAmapConfig', () => {
  it('marks the map as unavailable when the JS API key is missing', () => {
    expect(resolveAmapConfig({ key: undefined, securityJsCode: undefined })).toEqual({
      ok: false,
      reason: 'missing_key',
    });
  });

  it('keeps the optional security code when a key is configured', () => {
    expect(resolveAmapConfig({ key: 'amap-key', securityJsCode: 'safe-code' })).toEqual({
      key: 'amap-key',
      ok: true,
      securityJsCode: 'safe-code',
    });
  });
});
