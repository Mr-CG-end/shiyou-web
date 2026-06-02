import type { AuthApiResult } from '@/types/auth';
import { postBackendFormData } from './client';

const REVIEW_IMAGE_UPLOAD_ENDPOINT = '/api/v1/reviews/upload/review-images';
// 后端约定的 multipart 字段名（OAS：上传评价图片）。
const REVIEW_IMAGE_UPLOAD_FIELD = 'images';

type BackendReviewImageUploadData = {
  urls?: unknown;
};

function extractFirstUrl(data: BackendReviewImageUploadData | null): string | undefined {
  if (!data || !Array.isArray(data.urls)) {
    return undefined;
  }
  return data.urls.find((item): item is string => typeof item === 'string' && item.length > 0);
}

/**
 * 上传单张评价图片（multipart/form-data，字段名 images）。
 * 后端转存对象存储后返回可访问 URL；前端只保存该 URL，不在本地保留二进制。
 * @param file 用户选中的图片文件。
 * @returns 成功时返回图片访问 URL；失败时返回统一错误信封。
 */
export async function uploadReviewImage(file: File): Promise<AuthApiResult<string>> {
  const formData = new FormData();
  formData.append(REVIEW_IMAGE_UPLOAD_FIELD, file);

  const result = await postBackendFormData<BackendReviewImageUploadData>(
    REVIEW_IMAGE_UPLOAD_ENDPOINT,
    formData,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: { code: 'unknown', message: result.data.message } };
  }

  const url = extractFirstUrl(result.data.data);
  if (!url) {
    return { ok: false, error: { code: 'unknown', message: '服务返回格式异常，请稍后重试' } };
  }
  return { ok: true, data: url };
}
