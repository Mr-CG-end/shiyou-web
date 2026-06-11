import type { PublishRatingsState } from './_components/PublishMainFormStep';

export type PublishReviewDraft = {
  storeId: string;
  content: string;
  ratings: PublishRatingsState;
  tagIds: number[];
  dishCategoryIds: number[];
  perCapita: string;
  // 仅保存已成功上传的图片 URL（上传中或失败的不保存）
  uploadedImages: string[];
  // timestamp 用于可选的有效期判断
  timestamp: number;
};

const DRAFT_STORAGE_KEY = 'sy_publish_review_draft';

export function readPublishReviewDraft(storage: Storage): PublishReviewDraft | null {
  try {
    const data = storage.getItem(DRAFT_STORAGE_KEY);
    if (!data) {
      return null;
    }
    const parsed = JSON.parse(data) as Partial<PublishReviewDraft>;
    // 简单的类型保护，防止旧结构崩溃
    return {
      storeId: typeof parsed.storeId === 'string' ? parsed.storeId : '',
      content: typeof parsed.content === 'string' ? parsed.content : '',
      ratings: typeof parsed.ratings === 'object' && parsed.ratings !== null ? parsed.ratings : {},
      tagIds: Array.isArray(parsed.tagIds) ? parsed.tagIds : [],
      dishCategoryIds: Array.isArray(parsed.dishCategoryIds) ? parsed.dishCategoryIds : [],
      perCapita: typeof parsed.perCapita === 'string' ? parsed.perCapita : '',
      uploadedImages: Array.isArray(parsed.uploadedImages) ? parsed.uploadedImages : [],
      timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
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
