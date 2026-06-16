import type { PublishUploadedAsset } from '@/libs/api/publish-review';
import type { PublishRatingsState } from './_components/PublishMainFormStep';
import { PUBLISH_RATING_DIMENSIONS, PUBLISH_REVIEW_IMAGE_MAX } from './publish-review-state';

export type PublishReviewDraft = {
  storeId: string;
  content: string;
  ratings: PublishRatingsState;
  tagIds: number[];
  dishCategoryIds: number[];
  perCapita: string;
  // 仅保存已成功上传的图片 asset（上传中或失败的不保存）
  uploadedImages: PublishUploadedAsset[];
  // timestamp 用于可选的有效期判断
  timestamp: number;
};

const DRAFT_STORAGE_KEY = 'sy_publish_review_draft';
const RATING_MIN = 0.5;
const RATING_MAX = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function readPositiveIntegerArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0 || seen.has(item)) {
      continue;
    }
    seen.add(item);
    ids.push(item);
  }
  return ids;
}

function isSafeUploadedImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function readUploadedImages(value: unknown): PublishUploadedAsset[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const assets: PublishUploadedAsset[] = [];
  for (const item of value) {
    if (typeof item === 'string' && isSafeUploadedImageUrl(item)) {
      const url = item.trim();
      assets.push({ original_url: url, display_url: url });
      continue;
    }
    if (!isRecord(item)) {
      continue;
    }
    const originalUrl = item.original_url;
    const displayUrl = item.display_url;
    if (
      typeof originalUrl === 'string' &&
      isSafeUploadedImageUrl(originalUrl) &&
      typeof displayUrl === 'string' &&
      isSafeUploadedImageUrl(displayUrl)
    ) {
      assets.push({ original_url: originalUrl.trim(), display_url: displayUrl.trim() });
    }
  }
  return assets.slice(0, PUBLISH_REVIEW_IMAGE_MAX);
}

function readRatings(value: unknown): PublishRatingsState {
  if (!isRecord(value)) {
    return {};
  }

  const ratings: PublishRatingsState = {};
  for (const dim of PUBLISH_RATING_DIMENSIONS) {
    const rating = value[dim];
    if (
      typeof rating === 'number' &&
      Number.isFinite(rating) &&
      rating >= RATING_MIN &&
      rating <= RATING_MAX &&
      Number.isInteger(rating * 2)
    ) {
      ratings[dim] = rating;
    }
  }
  return ratings;
}

export function readPublishReviewDraft(storage: Storage): PublishReviewDraft | null {
  try {
    const data = storage.getItem(DRAFT_STORAGE_KEY);
    if (!data) {
      return null;
    }
    const parsed: unknown = JSON.parse(data);
    if (!isRecord(parsed)) {
      return null;
    }
    // 简单的类型保护，防止旧结构崩溃
    return {
      storeId: typeof parsed.storeId === 'string' ? parsed.storeId : '',
      content: typeof parsed.content === 'string' ? parsed.content : '',
      ratings: readRatings(parsed.ratings),
      tagIds: readPositiveIntegerArray(parsed.tagIds),
      dishCategoryIds: readPositiveIntegerArray(parsed.dishCategoryIds),
      perCapita: typeof parsed.perCapita === 'string' ? parsed.perCapita : '',
      uploadedImages: readUploadedImages(parsed.uploadedImages),
      timestamp:
        typeof parsed.timestamp === 'number' && Number.isFinite(parsed.timestamp)
          ? parsed.timestamp
          : Date.now(),
    };
  } catch {
    return null;
  }
}

export function savePublishReviewDraft(storage: Storage, draft: PublishReviewDraft): void {
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // 忽略 QuotaExceededError 等异常
  }
}

export function clearPublishReviewDraft(storage: Storage): void {
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
