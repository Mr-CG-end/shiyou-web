import type { PublishStoreKind } from './publish-review-state';

export const PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY = 'publishPendingStoreDraft';

export type PublishPendingStoreDraft = {
  name: string;
  // 单一固定「店铺类型」：1 食堂档口 / 2 校内店铺 / 3 校外店铺 / 4 外卖等等。
  storeKind?: PublishStoreKind;
  schoolName?: string;
  schoolId?: number;
  categories: string[];
  address: string;
  locationNote: string;
  poiName?: string;
  mapAddress?: string;
  latitude?: number;
  longitude?: number;
};

export type PublishLocationSelection = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type PublishLocationSummary = {
  title: string;
  description: string;
};

export function isWechatUserAgent(userAgent: string): boolean {
  return /MicroMessenger/i.test(userAgent);
}

export function isValidPublishCoordinatePair(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

// 位置说明是选填字段；保留 helper 供提交链路表达“此字段不阻塞创建”。
export function isPendingStoreLocationNoteReady(_locationNote: string): boolean {
  return true;
}

function isPublishPendingStoreDraft(value: unknown): value is PublishPendingStoreDraft {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const draft = value as Partial<PublishPendingStoreDraft>;
  if (
    typeof draft.name !== 'string' ||
    !Array.isArray(draft.categories) ||
    typeof draft.address !== 'string' ||
    typeof draft.locationNote !== 'string'
  ) {
    return false;
  }
  if (
    draft.storeKind !== undefined &&
    draft.storeKind !== 1 &&
    draft.storeKind !== 2 &&
    draft.storeKind !== 3 &&
    draft.storeKind !== 4
  ) {
    return false;
  }
  const hasLatitude = draft.latitude !== undefined;
  const hasLongitude = draft.longitude !== undefined;
  if (hasLatitude !== hasLongitude) {
    return false;
  }
  return !hasLatitude || isValidPublishCoordinatePair(draft.latitude, draft.longitude);
}

export function applyPublishLocationSelection(
  draft: PublishPendingStoreDraft,
  selection: PublishLocationSelection,
): PublishPendingStoreDraft {
  // 位置说明（locationNote）独立输入、不被地图覆盖；这里只回填地址 / 经纬度 / POI。
  return {
    ...draft,
    address: selection.address,
    latitude: selection.latitude,
    longitude: selection.longitude,
    mapAddress: selection.address,
    poiName: selection.name,
  };
}

export function formatPublishLocationSummary(
  draft: Pick<PublishPendingStoreDraft, 'address' | 'poiName'>,
): PublishLocationSummary {
  const address = draft.address.trim();
  return {
    title: draft.poiName?.trim() ?? address,
    description: address,
  };
}

export function savePublishPendingStoreDraft(
  storage: Pick<Storage, 'setItem'>,
  draft: PublishPendingStoreDraft,
): void {
  storage.setItem(PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

export function clearPublishPendingStoreDraft(storage: Pick<Storage, 'removeItem'>): void {
  storage.removeItem(PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY);
}

export function readPublishPendingStoreDraft(
  storage: Pick<Storage, 'getItem'>,
): PublishPendingStoreDraft | null {
  const raw = storage.getItem(PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPublishPendingStoreDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
