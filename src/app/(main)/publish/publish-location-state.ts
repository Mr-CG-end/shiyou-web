import type { PublishStoreScope } from '@/content/mock/publish-review';

export const PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY = 'publishPendingStoreDraft';

export type PublishPendingStoreDraft = {
  name: string;
  scope: PublishStoreScope;
  university?: string;
  campusType?: string;
  category: string;
  address: string;
  locationDescription: string;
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
  locationDescription: string;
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

function isPublishPendingStoreDraft(value: unknown): value is PublishPendingStoreDraft {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const draft = value as Partial<PublishPendingStoreDraft>;
  if (
    typeof draft.name !== 'string' ||
    (draft.scope !== 'in' && draft.scope !== 'out') ||
    typeof draft.category !== 'string' ||
    typeof draft.address !== 'string' ||
    typeof draft.locationDescription !== 'string'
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
  return {
    ...draft,
    address: selection.address,
    latitude: selection.latitude,
    locationDescription: selection.locationDescription,
    longitude: selection.longitude,
    mapAddress: selection.address,
    poiName: selection.name,
  };
}

export function formatPublishLocationSummary(
  draft: Pick<PublishPendingStoreDraft, 'address' | 'locationDescription' | 'poiName'>,
): PublishLocationSummary {
  const address = draft.address.trim();
  const note = draft.locationDescription.trim();
  return {
    title: draft.poiName?.trim() ?? address,
    description: note && note !== address ? `${address} · ${note}` : address,
  };
}

export function savePublishPendingStoreDraft(
  storage: Pick<Storage, 'setItem'>,
  draft: PublishPendingStoreDraft,
): void {
  storage.setItem(PUBLISH_PENDING_STORE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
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
