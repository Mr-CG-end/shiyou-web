import { describe, expect, it } from 'vitest';
import {
  applyPublishLocationSelection,
  clearPublishPendingStoreDraft,
  formatPublishLocationSummary,
  isPendingStoreLocationNoteReady,
  isWechatUserAgent,
  isValidPublishCoordinatePair,
  readPublishPendingStoreDraft,
  savePublishPendingStoreDraft,
} from './publish-location-state';
import type { PublishPendingStoreDraft, PublishLocationSelection } from './publish-location-state';

function createStorage(initial?: Record<string, string>): Storage {
  const entries = new Map(Object.entries(initial ?? {}));
  return {
    get length() {
      return entries.size;
    },
    clear: () => {
      entries.clear();
    },
    getItem: (key: string) => entries.get(key) ?? null,
    key: (index: number) => [...entries.keys()][index] ?? null,
    removeItem: (key: string) => {
      entries.delete(key);
    },
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
  };
}

const baseDraft: PublishPendingStoreDraft = {
  address: '',
  categories: ['炸鸡·汉堡'],
  locationNote: '二楼左侧靠近楼梯口',
  name: '西门阿姨烤冷面',
  storeKind: 3,
};

const selectedLocation: PublishLocationSelection = {
  address: '河南省新乡市牧野区建设东路46号',
  latitude: 35.332_31,
  longitude: 113.912_45,
  name: '河南师范大学东区食堂',
};

describe('isValidPublishCoordinatePair', () => {
  it('accepts finite latitude and longitude in map coordinate ranges', () => {
    expect(isValidPublishCoordinatePair(35.332_31, 113.912_45)).toBe(true);
  });

  it('rejects non-finite and out-of-range coordinates', () => {
    expect(isValidPublishCoordinatePair(Number.NaN, 113.912_45)).toBe(false);
    expect(isValidPublishCoordinatePair(91, 113.912_45)).toBe(false);
    expect(isValidPublishCoordinatePair(35.332_31, 181)).toBe(false);
  });
});

describe('isWechatUserAgent', () => {
  it('detects WeChat built-in browser user agents', () => {
    expect(
      isWechatUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0.48',
      ),
    ).toBe(true);
  });

  it('ignores ordinary browser user agents', () => {
    expect(
      isWechatUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
      ),
    ).toBe(false);
  });
});

describe('pending store draft storage', () => {
  it('round-trips a pending store draft with hidden coordinates', () => {
    const storage = createStorage();
    const draft = applyPublishLocationSelection(baseDraft, selectedLocation);

    savePublishPendingStoreDraft(storage, draft);

    expect(readPublishPendingStoreDraft(storage)).toEqual(draft);
  });

  it('clears the pending store draft when the publish flow is exited', () => {
    const storage = createStorage();
    savePublishPendingStoreDraft(storage, baseDraft);

    clearPublishPendingStoreDraft(storage);

    expect(readPublishPendingStoreDraft(storage)).toBeNull();
  });

  it('returns null for malformed or coordinate-invalid stored draft', () => {
    expect(
      readPublishPendingStoreDraft(createStorage({ publishPendingStoreDraft: '{' })),
    ).toBeNull();
    expect(
      readPublishPendingStoreDraft(
        createStorage({
          publishPendingStoreDraft: JSON.stringify({
            ...baseDraft,
            latitude: 120,
            longitude: 113.912_45,
          }),
        }),
      ),
    ).toBeNull();
  });
});

describe('applyPublishLocationSelection', () => {
  it('copies visible address fields and keeps coordinates in hidden draft fields', () => {
    const next = applyPublishLocationSelection(baseDraft, selectedLocation);

    expect(next.address).toBe(selectedLocation.address);
    expect(next.poiName).toBe(selectedLocation.name);
    expect(next.mapAddress).toBe(selectedLocation.address);
    expect(next.latitude).toBe(selectedLocation.latitude);
    expect(next.longitude).toBe(selectedLocation.longitude);
  });

  it('does not overwrite the independently-entered location note', () => {
    const next = applyPublishLocationSelection(baseDraft, selectedLocation);

    expect(next.locationNote).toBe(baseDraft.locationNote);
  });
});

describe('isPendingStoreLocationNoteReady', () => {
  it('rejects empty or whitespace-only location notes before creating a pending shop', () => {
    expect(isPendingStoreLocationNoteReady('')).toBe(false);
    expect(isPendingStoreLocationNoteReady('   ')).toBe(false);
  });

  it('accepts a non-empty location note after trimming', () => {
    expect(isPendingStoreLocationNoteReady(' 二楼左侧靠近楼梯口 ')).toBe(true);
  });
});

describe('formatPublishLocationSummary', () => {
  it('shows address text without leaking latitude or longitude', () => {
    const summary = formatPublishLocationSummary(
      applyPublishLocationSelection(baseDraft, selectedLocation),
    );

    expect(summary.title).toBe(selectedLocation.name);
    expect(summary.description).toContain(selectedLocation.address);
    expect(`${summary.title} ${summary.description}`).not.toContain(
      String(selectedLocation.latitude),
    );
    expect(`${summary.title} ${summary.description}`).not.toContain(
      String(selectedLocation.longitude),
    );
  });
});
