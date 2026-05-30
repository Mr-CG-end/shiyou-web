import { appCopy } from '@/content/copy';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewInteractionState,
} from '@/content/mock/review-detail';
import type { AuthApiResult, AuthError } from '@/types/auth';
import { getBackendJson, postBackendJson, deleteBackendJson } from './client';

const REVIEW_DETAIL_ENDPOINT = '/api/v1/reviews';
const REVIEW_COMMENTS_ENDPOINT = '/api/v1/review';

// 详情接口未返回店铺封面，统一走占位图（与 home.ts 保持一致）。
const DEFAULT_STORE_THUMB = '/assets/mock/mobile-home/stores/store-retao-canteen.webp';

// 已验证消费阈值：verified_status === 2。后端枚举语义待确认（见阶段计划待确认清单）。
const VERIFIED_STATUS_DONE = 2;

// user_reaction → 互动态映射。枚举待后端确认（见阶段计划）。
const REACTION_LIKED = 1;
const REACTION_DISLIKED = 2;

type BackendReviewUser = {
  id: number;
  nickname: string;
};

type BackendReviewShop = {
  id: number;
  name: string;
  category?: string;
  address?: string;
};

type BackendReviewImage = {
  url: string;
  sort_order?: number;
};

type BackendReviewTag = {
  name: string;
};

type BackendReviewDetail = {
  id: number;
  user: BackendReviewUser | null;
  shop: BackendReviewShop;
  content: string;
  cover_image?: string;
  images?: BackendReviewImage[];
  tags?: BackendReviewTag[];
  overall_score: number;
  taste_score: number;
  price_score: number;
  environment_score: number;
  service_score: number;
  avg_price: number;
  verified_status: number;
  like_count: number;
  dislike_count: number;
  comment_count: number;
  created_at: string;
  user_reaction: number | null;
};

type BackendReviewComment = {
  id: number;
  user: BackendReviewUser | null;
  content: string;
  like_count: number;
  is_liked?: boolean;
  created_at: string;
  reply_to?: BackendReviewUser | null;
  replies?: BackendReviewComment[];
};

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isBackendReviewUserOrNull(value: unknown): value is BackendReviewUser | null {
  return (
    value === null ||
    (isRecord(value) && typeof value.id === 'number' && typeof value.nickname === 'string')
  );
}

function isBackendReviewShop(value: unknown): value is BackendReviewShop {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    (value.category === undefined || typeof value.category === 'string') &&
    (value.address === undefined || typeof value.address === 'string')
  );
}

function isBackendReviewDetail(value: unknown): value is BackendReviewDetail {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    isBackendReviewUserOrNull(value.user) &&
    isBackendReviewShop(value.shop) &&
    typeof value.content === 'string' &&
    isFiniteNumber(value.overall_score) &&
    isFiniteNumber(value.taste_score) &&
    isFiniteNumber(value.price_score) &&
    isFiniteNumber(value.environment_score) &&
    isFiniteNumber(value.service_score) &&
    isFiniteNumber(value.avg_price) &&
    typeof value.verified_status === 'number' &&
    typeof value.like_count === 'number' &&
    typeof value.dislike_count === 'number' &&
    typeof value.comment_count === 'number' &&
    typeof value.created_at === 'string'
  );
}

function isBackendReviewComment(value: unknown): value is BackendReviewComment {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    isBackendReviewUserOrNull(value.user) &&
    typeof value.content === 'string' &&
    typeof value.like_count === 'number' &&
    typeof value.created_at === 'string'
  );
}

function resolveAuthorName(user: BackendReviewUser | null): string {
  return user?.nickname ?? appCopy.reviewDetailPage.author.anonymousName;
}

function mapImages(detail: BackendReviewDetail): string[] {
  if (Array.isArray(detail.images) && detail.images.length > 0) {
    return [...detail.images]
      .toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((image) => image.url)
      .filter((url) => url.length > 0);
  }
  return detail.cover_image && detail.cover_image.length > 0 ? [detail.cover_image] : [];
}

function resolveStoreCoverUrl(detail: BackendReviewDetail, images: string[]): string {
  if (detail.cover_image && detail.cover_image.length > 0) {
    return detail.cover_image;
  }
  return images[0] ?? DEFAULT_STORE_THUMB;
}

function mapInteractionState(reaction: number | null): ReviewInteractionState {
  if (reaction === REACTION_LIKED) {
    return 'liked';
  }
  if (reaction === REACTION_DISLIKED) {
    return 'disliked';
  }
  return 'none';
}

function mapBackendReviewDetail(detail: BackendReviewDetail): ReviewDetailData {
  const images = mapImages(detail);
  return {
    id: String(detail.id),
    interactionState: mapInteractionState(detail.user_reaction),
    store: {
      id: String(detail.shop.id),
      name: detail.shop.name,
      coverUrl: resolveStoreCoverUrl(detail, images),
      category: detail.shop.category ?? '',
      verifiedInfo: '',
      // 详情接口无店铺级评分 / 人均，复用评价级 overall_score / avg_price（语义近似，见阶段计划决策 1）。
      rating: detail.overall_score,
      pricePerPerson: detail.avg_price,
      address: detail.shop.address ?? '',
      openHours: '',
    },
    author: {
      id: detail.user ? String(detail.user.id) : '',
      name: resolveAuthorName(detail.user),
    },
    timeAgo: detail.created_at,
    isPublished: detail.verified_status === VERIFIED_STATUS_DONE,
    content: detail.content,
    images,
    tags: detail.tags?.map((tag) => tag.name) ?? [],
    subRatings: {
      taste: detail.taste_score,
      value: detail.price_score,
      environment: detail.environment_score,
      service: detail.service_score,
    },
    metrics: {
      likes: detail.like_count,
      dislikes: detail.dislike_count,
      commentsCount: detail.comment_count,
    },
    comments: [],
  };
}

function mapBackendComment(comment: BackendReviewComment): ReviewComment {
  const replies = Array.isArray(comment.replies)
    ? comment.replies.filter(isBackendReviewComment).map(mapBackendComment)
    : [];

  return {
    id: String(comment.id),
    author: {
      id: comment.user ? String(comment.user.id) : '',
      name: resolveAuthorName(comment.user),
    },
    content: comment.content,
    timeAgo: comment.created_at,
    likes: comment.like_count,
    isLiked: comment.is_liked ?? false,
    ...(comment.reply_to ? { replyTo: comment.reply_to.nickname } : {}),
    ...(replies.length > 0 ? { replies } : {}),
  };
}

// 拉取评价详情主体。
// 网络 / 格式异常或业务码非 200 → ok:false（页面 error）；
// 命中但 data 为 null → ok:true, data:null（页面 empty / 不可访问）。
// 评论列表不在本接口返回，需另调 getReviewComments 合并。
export async function getReviewDetail(id: string): Promise<AuthApiResult<ReviewDetailData | null>> {
  const result = await getBackendJson<unknown>(
    `${REVIEW_DETAIL_ENDPOINT}/${encodeURIComponent(id)}`,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (result.data.data === null) {
    return { ok: true, data: null };
  }
  if (!isBackendReviewDetail(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: mapBackendReviewDetail(result.data.data) };
}

// 拉取评价评论列表。后端为扁平单层、无分页，空列表返回 data.comments: null，
// 此处统一兜底为 []。
export async function getReviewComments(id: string): Promise<AuthApiResult<ReviewComment[]>> {
  const result = await getBackendJson<{ comments?: unknown }>(
    `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(id)}/comments`,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  const rawComments = isRecord(payload) ? payload.comments : null;
  if (rawComments === null || rawComments === undefined) {
    return { ok: true, data: [] };
  }
  if (!Array.isArray(rawComments)) {
    return makeUnknownError();
  }

  return {
    ok: true,
    data: rawComments.filter(isBackendReviewComment).map(mapBackendComment),
  };
}

export type BackendReviewVoteResult = {
  like_count: number;
  dislike_count: number;
  user_reaction: number | null;
};

export async function voteReview(
  id: string,
  action: 'like' | 'dislike',
): Promise<AuthApiResult<{ interactionState: ReviewInteractionState }>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(id)}/${action}`;
  const result = await postBackendJson<BackendReviewVoteResult>(endpoint, {});

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  if (!payload) {
    return makeUnknownError();
  }

  return {
    ok: true,
    data: {
      interactionState: mapInteractionState(payload.user_reaction),
    },
  };
}

export async function publishComment(
  reviewId: string,
  content: string,
): Promise<AuthApiResult<ReviewComment>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(reviewId)}/comment`;
  const result = await postBackendJson<BackendReviewComment>(endpoint, { content });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  if (!payload || !isBackendReviewComment(payload)) {
    return makeUnknownError();
  }

  return { ok: true, data: mapBackendComment(payload) };
}

export async function publishReply(
  commentId: string,
  content: string,
): Promise<AuthApiResult<ReviewComment>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/review-comment/${encodeURIComponent(
    commentId,
  )}/reply`;
  const result = await postBackendJson<BackendReviewComment>(endpoint, { content });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  if (!payload || !isBackendReviewComment(payload)) {
    return makeUnknownError();
  }

  return { ok: true, data: mapBackendComment(payload) };
}

export async function toggleCommentLike(commentId: string): Promise<AuthApiResult<boolean>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/review-comment/${encodeURIComponent(
    commentId,
  )}/like`;
  const result = await postBackendJson<{ liked: boolean }>(endpoint, {});

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  return { ok: true, data: payload?.liked ?? false };
}

export async function deleteComment(commentId: string): Promise<AuthApiResult<void>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/review-comment/${encodeURIComponent(commentId)}`;
  const result = await deleteBackendJson<never>(endpoint);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  return { ok: true, data: undefined };
}

export async function reportReview(
  reviewId: string,
  reasonType: number,
  reasonDetail?: string,
): Promise<AuthApiResult<void>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(reviewId)}/report`;
  const result = await postBackendJson<never>(endpoint, {
    reason_type: reasonType,
    ...(reasonDetail ? { reason_detail: reasonDetail } : {}),
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  return { ok: true, data: undefined };
}

export async function deleteReview(reviewId: string): Promise<AuthApiResult<void>> {
  const endpoint = `${REVIEW_DETAIL_ENDPOINT}/${encodeURIComponent(reviewId)}`;
  const result = await deleteBackendJson<never>(endpoint);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  return { ok: true, data: undefined };
}
