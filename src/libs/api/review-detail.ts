import { appCopy } from '@/content/copy';
import type { AuthApiResult, AuthError } from '@/types/auth';
import type {
  ReviewComment,
  ReviewDetailData,
  ReviewDetailImage,
  ReviewInteractionState,
} from '@/types/review-detail';
import { normalizeBackendAvatarUrl } from './avatar';
import { getBackendJson, postBackendJson, deleteBackendJson, putBackendJson } from './client';

const REVIEW_DETAIL_ENDPOINT = '/api/v1/reviews';

/**
 * Note: Interaction endpoints (like voteReview, toggleCommentLike) use the singular
 * form `/api/v1/review` as their prefix, while general info endpoints use the plural `/api/v1/reviews`.
 * This is an intentional backend design.
 */
const REVIEW_COMMENTS_ENDPOINT = '/api/v1/review';
const DEFAULT_STORE_COVER_URL = '/assets/defaults/default-store-cover.webp';

// 已验证消费阈值：verified_status === 2。后端枚举语义待确认（见阶段计划待确认清单）。
const VERIFIED_STATUS_DONE = 2;

// user_reaction → 互动态映射。枚举待后端确认（见阶段计划）。
const REACTION_LIKED = 1;
const REACTION_DISLIKED = 2;

type BackendReviewUser = {
  id: number;
  nickname: string;
  avatar?: string;
};

type BackendReviewShop = {
  id: number;
  name: string;
  address?: string;
  cover_image?: string;
};

type BackendReviewImage = {
  display_url?: string;
  original_url?: string;
  sort_order?: number;
  url?: string;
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

type BackendReviewCommentWritePayload = {
  id: number;
  user?: unknown;
  user_id?: unknown;
  content: string;
  like_count: number;
  created_at: string;
  reply_to?: unknown;
  User?: unknown;
  ReplyUser?: unknown;
};

type BackendReviewCommentsPayload = {
  list?: unknown;
  total?: unknown;
  page?: unknown;
  size?: unknown;
  total_page?: unknown;
};

export type ReviewCommentsPagination = {
  hasMore: boolean;
  page: number;
  pageSize: number;
  total: number;
};

type ReviewCommentsResult = {
  comments: ReviewComment[];
  pagination: ReviewCommentsPagination;
  total: number;
};

const REVIEW_COMMENTS_DEFAULT_PAGE = 1;
const REVIEW_COMMENTS_DEFAULT_PAGE_SIZE = 20;
const REVIEW_COMMENTS_MAX_PAGE_SIZE = 20;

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

function isBackendReviewReaction(value: unknown): value is number | null {
  return value === null || value === 0 || value === REACTION_LIKED || value === REACTION_DISLIKED;
}

function isBackendReviewUserOrNull(value: unknown): value is BackendReviewUser | null {
  return (
    value === null ||
    (isRecord(value) &&
      typeof value.id === 'number' &&
      typeof value.nickname === 'string' &&
      (value.avatar === undefined || typeof value.avatar === 'string'))
  );
}

function isBackendReviewShop(value: unknown): value is BackendReviewShop {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    (value.address === undefined || typeof value.address === 'string') &&
    (value.cover_image === undefined || typeof value.cover_image === 'string')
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
    typeof value.comment_count === 'number' &&
    typeof value.created_at === 'string' &&
    isBackendReviewReaction(value.user_reaction)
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

function isBackendReviewCommentWritePayload(
  value: unknown,
): value is BackendReviewCommentWritePayload {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.content === 'string' &&
    typeof value.like_count === 'number' &&
    typeof value.created_at === 'string'
  );
}

function resolveAuthorName(user: BackendReviewUser | null): string {
  return user?.nickname ?? appCopy.reviewDetailPage.author.anonymousName;
}

function normalizeBackendWriteUser(value: unknown): BackendReviewUser | null | undefined {
  if (value === null) {
    return null;
  }
  if (isBackendReviewUserOrNull(value)) {
    return value;
  }
  if (!isRecord(value)) {
    return undefined;
  }

  const id = typeof value.id === 'number' ? value.id : value.ID;
  const nickname = typeof value.nickname === 'string' ? value.nickname : value.Nickname;
  if (typeof id !== 'number' || typeof nickname !== 'string' || nickname.trim().length === 0) {
    return undefined;
  }

  const avatar = typeof value.avatar === 'string' ? value.avatar : value.Avatar;
  return {
    id,
    nickname,
    ...(typeof avatar === 'string' ? { avatar } : {}),
  };
}

function mapBackendAuthor(user: BackendReviewUser | null): ReviewComment['author'] {
  const avatarUrl = normalizeBackendAvatarUrl(user);
  return {
    id: user ? String(user.id) : '',
    name: resolveAuthorName(user),
    ...(avatarUrl ? { avatarUrl } : {}),
  };
}

function mapPublishedCommentAuthor(
  comment: BackendReviewCommentWritePayload,
): ReviewComment['author'] {
  const normalizedUser = normalizeBackendWriteUser(comment.user ?? comment.User);
  if (normalizedUser !== undefined) {
    return mapBackendAuthor(normalizedUser);
  }

  return {
    id: typeof comment.user_id === 'number' ? String(comment.user_id) : '',
    name: appCopy.reviewDetailPage.comments.currentUserName,
    tag: appCopy.reviewDetailPage.comments.currentUserTag,
  };
}

function resolvePublishedReplyTo(comment: BackendReviewCommentWritePayload): string | undefined {
  const normalizedReplyTo = normalizeBackendWriteUser(comment.reply_to);
  if (normalizedReplyTo) {
    return normalizedReplyTo.nickname;
  }

  const normalizedReplyUser = normalizeBackendWriteUser(comment.ReplyUser);
  return normalizedReplyUser?.nickname;
}

function mapImages(detail: BackendReviewDetail): ReviewDetailImage[] {
  if (Array.isArray(detail.images) && detail.images.length > 0) {
    return [...detail.images]
      .toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((image) => {
        const displayUrl = image.display_url ?? image.url ?? image.original_url ?? '';
        const originalUrl = image.original_url ?? displayUrl;
        return { displayUrl, originalUrl };
      })
      .filter((image) => image.displayUrl.length > 0);
  }
  return detail.cover_image && detail.cover_image.length > 0
    ? [{ displayUrl: detail.cover_image, originalUrl: detail.cover_image }]
    : [];
}

function resolveStoreCoverUrl(detail: BackendReviewDetail): string {
  if (detail.shop.cover_image && detail.shop.cover_image.length > 0) {
    return detail.shop.cover_image;
  }
  return DEFAULT_STORE_COVER_URL;
}

function mapInteractionState(reaction: number | null): ReviewInteractionState {
  if (reaction === REACTION_LIKED) {
    return 'liked';
  }
  return 'none';
}

function mapBackendReviewDetail(detail: BackendReviewDetail): ReviewDetailData {
  const images = mapImages(detail);
  return {
    id: String(detail.id),
    interactionState: mapInteractionState(detail.user_reaction),
    verifiedStatus: detail.verified_status,
    store: {
      id: String(detail.shop.id),
      name: detail.shop.name,
      coverUrl: resolveStoreCoverUrl(detail),
      verifiedInfo: '',
      // 详情接口无店铺级评分 / 人均，复用评价级 overall_score / avg_price（语义近似，见阶段计划决策 1）。
      rating: detail.overall_score,
      pricePerPerson: detail.avg_price,
      address: detail.shop.address ?? '',
      openHours: '',
    },
    author: mapBackendAuthor(detail.user),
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
    author: mapBackendAuthor(comment.user),
    content: comment.content,
    timeAgo: comment.created_at,
    likes: comment.like_count,
    isLiked: comment.is_liked ?? false,
    ...(comment.reply_to ? { replyTo: comment.reply_to.nickname } : {}),
    ...(replies.length > 0 ? { replies } : {}),
  };
}

function mapBackendPublishedComment(comment: BackendReviewCommentWritePayload): ReviewComment {
  const replyTo = resolvePublishedReplyTo(comment);
  return {
    id: String(comment.id),
    author: mapPublishedCommentAuthor(comment),
    content: comment.content,
    timeAgo: appCopy.reviewDetailPage.comments.justNow,
    likes: comment.like_count,
    isLiked: false,
    ...(replyTo ? { replyTo } : {}),
  };
}

function normalizeCommentPage(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : REVIEW_COMMENTS_DEFAULT_PAGE;
}

function normalizeCommentPageSize(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= REVIEW_COMMENTS_MAX_PAGE_SIZE
    ? value
    : REVIEW_COMMENTS_DEFAULT_PAGE_SIZE;
}

function buildReviewCommentsEndpoint(
  id: string,
  options: { page?: number; size?: number } = {},
): string {
  const params = new URLSearchParams({
    page: String(normalizeCommentPage(options.page)),
    size: String(normalizeCommentPageSize(options.size)),
  });
  return `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(id)}/comments?${params.toString()}`;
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

// 拉取评价评论列表。后端返回 data.list，total 统计一级评论数。
export async function getReviewComments(
  id: string,
  options: { page?: number; size?: number } = {},
): Promise<AuthApiResult<ReviewCommentsResult>> {
  const result = await getBackendJson<BackendReviewCommentsPayload>(
    buildReviewCommentsEndpoint(id, options),
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  const rawComments = isRecord(payload) ? payload.list : undefined;
  if (!Array.isArray(rawComments)) {
    return makeUnknownError();
  }
  const comments = rawComments.filter(isBackendReviewComment).map(mapBackendComment);
  const page =
    typeof payload?.page === 'number' ? payload.page : normalizeCommentPage(options.page);
  const pageSize =
    typeof payload?.size === 'number' ? payload.size : normalizeCommentPageSize(options.size);
  const total = typeof payload?.total === 'number' ? payload.total : comments.length;
  const totalPage =
    typeof payload?.total_page === 'number' ? payload.total_page : Math.ceil(total / pageSize);

  return {
    ok: true,
    data: {
      comments,
      pagination: {
        hasMore: page < totalPage,
        page,
        pageSize,
        total,
      },
      total,
    },
  };
}

type BackendReviewVoteResult = {
  like_count: number;
  user_reaction: number | null;
};

export async function voteReview(
  id: string,
  action: 'like',
): Promise<
  AuthApiResult<{
    interactionState: ReviewInteractionState;
    likeCount: number;
  }>
> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(id)}/${action}`;
  const result = await postBackendJson<BackendReviewVoteResult>(endpoint, {});

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const payload = result.data.data;
  if (
    !isRecord(payload) ||
    typeof payload.like_count !== 'number' ||
    !isBackendReviewReaction(payload.user_reaction)
  ) {
    return makeUnknownError();
  }

  return {
    ok: true,
    data: {
      interactionState: mapInteractionState(payload.user_reaction),
      likeCount: payload.like_count,
    },
  };
}

export async function toggleReviewLikeAccepted(id: string): Promise<AuthApiResult<true>> {
  const endpoint = `${REVIEW_COMMENTS_ENDPOINT}/${encodeURIComponent(id)}/like`;
  const result = await postBackendJson<unknown>(endpoint, {});

  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  return { ok: true, data: true };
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
  if (!payload || !isBackendReviewCommentWritePayload(payload)) {
    return makeUnknownError();
  }

  return { ok: true, data: mapBackendPublishedComment(payload) };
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
  if (!payload || !isBackendReviewCommentWritePayload(payload)) {
    return makeUnknownError();
  }

  return { ok: true, data: mapBackendPublishedComment(payload) };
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

type ReviewUpdatePayload = {
  content?: string;
  voucherUrl?: string;
  images?: string[];
};

export async function updateReview(
  id: string,
  payload: ReviewUpdatePayload,
): Promise<AuthApiResult<void>> {
  const endpoint = `${REVIEW_DETAIL_ENDPOINT}/${encodeURIComponent(id)}`;
  const body: Record<string, unknown> = {};
  if (payload.content !== undefined) {
    body.content = payload.content;
  }
  if (payload.voucherUrl !== undefined) {
    body.voucher_url = payload.voucherUrl;
  }
  if (payload.images !== undefined) {
    body.images = payload.images;
  }

  const result = await putBackendJson<never>(endpoint, body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  return { ok: true, data: undefined };
}
