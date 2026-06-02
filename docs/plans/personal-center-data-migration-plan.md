# 个人中心 · 数据迁移子系统 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把个人中心「个人主页 / 编辑资料 / 我的评价 / 我的点赞」从本地 mock 路由迁移到真实后端接口，删除 mock 层。

**Architecture:** 沿用 `search` / `home` 模块的 adapter 范式——`src/libs/api/profile.ts` 用 `client.ts` 的 `getBackendJson/putBackendJson/deleteBackendJson/postBackendFormData` 请求真实接口、把后端 snake_case 映射成前端 camelCase 类型，错误统一归一为 `AuthApiResult`，不抛异常。我的评价 / 我的点赞列表项结构与首页信息流一致，故**复用** `home.ts` 的 `BackendReviewItem`/`isBackendReviewListData`/`mapBackendReviewToFeedItem`/`mapBackendPagination` 与 `HomeReviewCard` 组件；两个列表共用一个新的 `ProfileReviewFeed` 容器组件（加载 / 分页 / 空 / 错误态）。

**Tech Stack:** Next.js App Router (React 19, React Compiler)、TypeScript、Tailwind v4、antd-mobile（Dialog/Toast/ImageViewer）、vitest、`next/image`。

**前置依据：** 上游规格 `docs/plans/personal-center-phase-plan.md`（Phase 1–2 + 接口清单 + 待确认清单，均已与后端确认）。

**本计划不含（属子系统②，另出计划）：** `/profile/settings*` 账号与安全（account_info 展示、改密码、换手机、换邮箱、退出登录、共享验证码组件）。本计划交付后 `/profile`、`/profile/edit`、`/profile/reviews`、`/profile/likes` 走真实接口；`/profile/settings` 维持现有占位不动。

---

## 接口契约（已确认）

后端统一 envelope：`{ code:number, message:string, data:T|null }`，均需 `Authorization: Bearer`（由 `client.ts` 注入）。

- `GET /api/v1/users/profile` → `data: { id, created_at, nickname, avatar, bio, city, like_count, receive_like_count, review_count }`。
- `PUT /api/v1/users/profile` ← `{ nickname?, bio?, city? }`（不含头像）；`data` 无实义。
- `POST /api/v1/users/avatar`（multipart 字段 `avatar`）→ `data: { url:string }`。
- `GET /api/v1/users/my_reviews?page&size` / `GET /api/v1/users/my_likes?page&size` → `data: { list[], total, page, size, total_page }`，`list[]` = 首页评价模型。
- `DELETE /api/v1/reviews/{id}` → 删除我的评价。

真实样例（节选）：头像 URL 为 **HTTPS** `https://192.168.10.7:9000/users-avatar/...png`；评价图为 **HTTP** `http://192.168.10.7:9000/review-images/...webp`；`created_at` 为相对时间串如 `"2天前"`；`user_reaction`: `null|1|2`；my_likes 的 `user` 可为 `null`。

## File Structure

| 文件 | 动作 | 职责 |
| --- | --- | --- |
| `src/libs/api/home.ts` | 改 | `BackendReviewUser` 增 `avatar?`；mapper 用真实头像；`user_reaction` 放宽 `number\|null` |
| `src/libs/api/home.test.ts` | 改 | 补真实头像 / user_reaction 映射用例 |
| `src/content/copy.ts` | 改 | 补 `profilePage` 的 joinDate / 列表状态 / 编辑头像上传等文案 |
| `src/types/profile.ts` | 重写 | 仅保留 `ProfileUser`（对齐后端）、`ProfileUpdateInput`；删评价 / 点赞 / overview 旧类型 |
| `src/libs/api/profile.ts` | 重写 | 真实接口 adapter：getProfile/updateProfile/uploadAvatar/getMyReviews/getMyLikes/deleteMyReview |
| `src/libs/api/profile.test.ts` | 重写 | 覆盖映射 + 分页 + 错误归一 |
| `next.config.ts` | 改 | remotePatterns 增 `https` `192.168.10.7:9000` |
| `src/app/(main)/profile/_components/ProfileUserCard.tsx` | 重写 | 真实 getProfile + loading/error/ready 三态 |
| `src/app/(main)/profile/_components/EditProfileForm.tsx` | 重写 | 真实头像上传 + PUT 文本字段 |
| `src/app/(main)/profile/_components/ProfileReviewFeed.tsx` | 新建 | 列表容器：加载 / 分页 / 空 / 错误态 |
| `src/app/(main)/profile/_components/MyReviewItem.tsx` | 新建 | `HomeReviewCard` + 删除按钮包装 |
| `src/app/(main)/profile/_components/MyReviewsList.tsx` | 重写 | 用 ProfileReviewFeed + MyReviewItem + 删除 |
| `src/app/(main)/profile/_components/MyLikesList.tsx` | 重写 | 用 ProfileReviewFeed + HomeReviewCard |
| `src/app/(main)/profile/_components/MyReviewCard.tsx` | 删 | 被 MyReviewItem 取代 |
| `src/app/(main)/profile/_components/LikedReviewCard.tsx` | 删 | 被 HomeReviewCard 取代 |
| `src/content/mock/profile.ts` | 删 | mock 数据不再使用 |
| `src/app/api/profile/**` | 删 | 本地 mock 路由不再使用 |

---

## Task 1: 扩展首页评价 mapper 支持真实头像与 user_reaction

**Files:**
- Modify: `src/libs/api/home.ts:49-52`（`BackendReviewUser`）、`:60-80`（`BackendReviewItem`）、`:102-104`（`isBackendReviewUser`）、`:246-271`（`mapBackendReviewToFeedItem`）
- Test: `src/libs/api/home.test.ts`

- [ ] **Step 1: 加失败测试** — 在 `home.test.ts` 的 `describe('home API adapter', ...)` 内、`error normalization` 之前新增：

```ts
it('maps the real author avatar and non-null user_reaction', async () => {
  const reviewWithAvatar = {
    ...backendReview,
    user: {
      id: 2,
      nickname: '用户小红',
      avatar: 'https://192.168.10.7:9000/users-avatar/avatars/21/a.png',
    },
    user_reaction: 1,
  };
  fetchMock.mockResolvedValueOnce(
    backendReviewsResponse({
      list: [reviewWithAvatar],
      total: 1,
      page: 1,
      size: 20,
      total_page: 1,
    }),
  );

  const result = await getHomeSnapshot({});

  expect(result.ok).toBe(true);
  if (!result.ok) {
    return;
  }
  expect(result.data.feedItems[0]?.author.avatar).toBe(
    'https://192.168.10.7:9000/users-avatar/avatars/21/a.png',
  );
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run src/libs/api/home.test.ts -t "real author avatar"`
Expected: FAIL — `author.avatar` 仍是 `/assets/mock/mobile-home/avatars/avatar-author-girl.webp`（写死的默认）。

- [ ] **Step 3: 改类型与 mapper** — 在 `src/libs/api/home.ts`：

`BackendReviewUser` 增加可选 `avatar`：

```ts
type BackendReviewUser = {
  id: number;
  nickname: string;
  avatar?: string;
};
```

`BackendReviewItem` 的 `user_reaction` 放宽：

```ts
  created_at: string;
  user_reaction: number | null;
};
```

`isBackendReviewUser` 允许可选 `avatar`（保持 id/nickname 必填）：

```ts
function isBackendReviewUser(value: unknown): value is BackendReviewUser {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.nickname === 'string' &&
    (value.avatar === undefined || typeof value.avatar === 'string')
  );
}
```

`mapBackendReviewToFeedItem` 的 `author.avatar` 用真实头像、缺省回退默认：

```ts
    author: {
      name: item.user?.nickname ?? feedCopy.anonymousAuthor,
      avatar:
        item.user?.avatar && item.user.avatar.length > 0
          ? item.user.avatar
          : DEFAULT_AUTHOR_AVATAR,
    },
```

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm exec vitest run src/libs/api/home.test.ts`
Expected: PASS（新用例 + 原有用例，原默认头像用例因 `backendReview.user` 无 avatar 仍回退默认）。

- [ ] **Step 5: 提交**

```bash
git add src/libs/api/home.ts src/libs/api/home.test.ts
git commit -m "feat(个人中心): 首页评价 mapper 支持真实头像与 user_reaction"
```

---

## Task 2: 补个人中心文案 key

**Files:**
- Modify: `src/content/copy.ts`（`profilePage` 对象，约 365–479 行）

- [ ] **Step 1: 加 joinDate 模板与重试文案** — 在 `profilePage.states` 对象内补 `retry`，并在 `profilePage` 顶层（`backLabel` 之后）补 `joinDateTemplate`：

```ts
  profilePage: {
    backLabel: '返回',
    joinDateTemplate: (year: string, month: number) => `${year} 年 ${month} 月加入`,
```

`states` 改为：

```ts
    states: {
      empty: '还没有发布评价，去分享第一条真实体验吧',
      error: '个人资料加载失败，点一下重试',
      retry: '重试',
      loading: '加载中...',
    },
```

- [ ] **Step 2: 加列表分页状态文案** — 在 `profilePage` 内（`likesPage` 之后）新增共享 `listStates`：

```ts
    listStates: {
      loadError: '加载失败，点一下重试',
      retry: '重试',
      loadingMore: '加载中...',
      noMore: '没有更多了',
    },
```

- [ ] **Step 3: 改编辑页头像文案** — 把 `editPage.avatarHint` 改掉并补上传相关文案：

```ts
      avatarLabel: '头像',
      avatarChangeAction: '更换头像',
      avatarHint: '点击头像上传新图片，支持 JPG / PNG，5MB 以内',
      avatarUploadingAction: '上传中...',
      avatarUploadedToast: '头像已更新',
      avatarUploadFailedToast: '头像上传失败，请重试',
      avatarTypeError: '请选择 JPG / PNG 图片',
      avatarSizeError: '图片需小于 5MB',
```

- [ ] **Step 4: 校验类型**

Run: `pnpm run check:types`
Expected: PASS（仅新增字段，无引用方破坏）。

- [ ] **Step 5: 提交**

```bash
git add src/content/copy.ts
git commit -m "feat(个人中心): 补资料/列表状态/头像上传文案"
```

---

## Task 3: 重写个人中心类型

**Files:**
- Modify: `src/types/profile.ts`（整文件替换）

- [ ] **Step 1: 替换为对齐后端的类型** — 整文件替换为：

```ts
/**
 * 个人中心类型契约。`ProfileUser` 为 `GET /users/profile` 经 adapter 映射后的本人资料形状；
 * 我的评价 / 我的点赞列表项复用首页 `ReviewFeedItem`，不在此重复声明。
 */
export type ProfileUser = {
  nickname: string;
  avatar: string;
  bio: string;
  city: string;
  /** 已格式化的加入时间，如「2026 年 5 月加入」 */
  joinDate: string;
  /** 发布评价数（后端 review_count） */
  reviewsCount: number;
  /** 获赞总数（后端 receive_like_count） */
  likesReceived: number;
  /** 我的点赞数（后端 like_count） */
  likesGiven: number;
};

export type ProfileUpdateInput = {
  nickname?: string;
  bio?: string;
  city?: string;
};
```

- [ ] **Step 2: 校验类型（预期此处会报旧引用错误）**

Run: `pnpm run check:types`
Expected: FAIL — 旧 `ProfileOverview/ProfileReviewItem/...` 的引用方（`profile.ts`、`content/mock/profile.ts`、`api/profile` 路由、组件）报错。这些将在后续 Task 修复 / 删除。**本步不修复，仅确认错误范围限于待改文件。**

- [ ] **Step 3: 暂不提交**

类型重写会连带破坏旧引用，与 Task 4–11 一并完成后统一通过 `check:types`，故本 Task 不单独提交，留待 Task 4 起逐步修复。

---

## Task 4: 重写 profile adapter 核心（资料 / 更新 / 头像）

**Files:**
- Modify: `src/libs/api/profile.ts`（整文件替换；本 Task 写前半部分，Task 5 续写列表部分）
- Test: `src/libs/api/profile.test.ts`（整文件替换）

- [ ] **Step 1: 写失败测试** — 整文件替换 `src/libs/api/profile.test.ts` 为：

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMyReview,
  getMyLikes,
  getMyReviews,
  getProfile,
  updateProfile,
  uploadAvatar,
} from './profile';

const fetchMock = vi.fn<typeof fetch>();

function backendResponse(payload: unknown): Response {
  return Response.json(payload);
}

function requestUrlAt(callIndex = 0): URL {
  const requestUrl = fetchMock.mock.calls[callIndex]?.[0];
  if (typeof requestUrl !== 'string') {
    throw new TypeError('expected fetch to be called with a URL string');
  }
  return new URL(requestUrl, 'http://localhost');
}

function requestMethodAt(callIndex = 0): string | undefined {
  return fetchMock.mock.calls[callIndex]?.[1]?.method;
}

const backendProfile = {
  id: 12,
  created_at: '2026-05-25T21:57:45.67+08:00',
  nickname: '惠琳',
  avatar: 'https://192.168.10.7:9000/users-avatar/avatars/12/a.png',
  bio: '美食治愈一切',
  city: '新乡',
  like_count: 36,
  receive_like_count: 128,
  review_count: 12,
};

const backendReview = {
  id: 6,
  user: { id: 3, nickname: '用户小明', avatar: 'https://img/u.png' },
  shop: { id: 4, name: '星湖园食堂', address: '武汉大学星湖园食堂' },
  content: '评价内容',
  overall_score: 1.5,
  avg_price: 22,
  images: [{ id: 8, url: 'http://img/r.webp', sort_order: 1 }],
  cover_image: 'http://img/r.webp',
  tags: [{ id: 7, name: '超值划算' }],
  verified_status: 2,
  like_count: 13,
  comment_count: 18,
  created_at: '2天前',
  user_reaction: null,
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('profile adapter', () => {
  it('gets and maps the profile', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: backendProfile }),
    );

    const result = await getProfile();

    expect(requestUrlAt().pathname).toBe('/api/v1/users/profile');
    expect(requestMethodAt()).toBe('GET');
    expect(result).toEqual({
      ok: true,
      data: {
        nickname: '惠琳',
        avatar: 'https://192.168.10.7:9000/users-avatar/avatars/12/a.png',
        bio: '美食治愈一切',
        city: '新乡',
        joinDate: '2026 年 5 月加入',
        reviewsCount: 12,
        likesReceived: 128,
        likesGiven: 36,
      },
    });
  });

  it('PUTs only provided profile fields', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: null }),
    );

    const result = await updateProfile({ nickname: '新昵称' });

    expect(requestUrlAt().pathname).toBe('/api/v1/users/profile');
    expect(requestMethodAt()).toBe('PUT');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ nickname: '新昵称' }));
    expect(result).toEqual({ ok: true, data: true });
  });

  it('uploads avatar and returns the url', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { url: 'https://img/new.webp' } }),
    );

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const result = await uploadAvatar(file);

    expect(requestUrlAt().pathname).toBe('/api/v1/users/avatar');
    expect(requestMethodAt()).toBe('POST');
    expect(result).toEqual({ ok: true, data: 'https://img/new.webp' });
  });

  it('maps code !== 200 to an unknown error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 10002, message: '登录身份无效', data: null }),
    );

    const result = await getProfile();

    expect(result).toEqual({ ok: false, error: { code: 'unknown', message: '登录身份无效' } });
  });

  it('maps malformed profile data to network_error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { nickname: 1 } }),
    );

    const result = await getProfile();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });

  it('gets and maps my_reviews with pagination', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { list: [backendReview], total: 1, page: 1, size: 20, total_page: 1 },
      }),
    );

    const result = await getMyReviews(1, 20);

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/users/my_reviews');
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: '1', size: '20' });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]).toMatchObject({ id: '6', storeName: '星湖园食堂' });
    expect(result.data.pagination).toEqual({ page: 1, pageSize: 20, total: 1, hasMore: false });
  });

  it('gets my_likes from its own endpoint', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { list: [], total: 0, page: 1, size: 20, total_page: 0 },
      }),
    );

    await getMyLikes(2, 20);

    const url = requestUrlAt();
    expect(url.pathname).toBe('/api/v1/users/my_likes');
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2', size: '20' });
  });

  it('deletes a review by id', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: null }),
    );

    const result = await deleteMyReview('6');

    expect(requestUrlAt().pathname).toBe('/api/v1/reviews/6');
    expect(requestMethodAt()).toBe('DELETE');
    expect(result).toEqual({ ok: true, data: true });
  });

  it('returns a normalized error when fetch rejects, never throws', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await getProfile();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run src/libs/api/profile.test.ts`
Expected: FAIL — 旧 `profile.ts` 不导出 `getProfile/uploadAvatar/getMyReviews/getMyLikes`（导出的是 `getProfileOverview` 等）。

- [ ] **Step 3: 重写 adapter** — 整文件替换 `src/libs/api/profile.ts` 为：

```ts
import { appCopy } from '@/content/copy';
import type { AuthApiResult, AuthError } from '@/types/auth';
import type { HomePagination, ReviewFeedItem } from '@/types/home';
import type { ProfileUpdateInput, ProfileUser } from '@/types/profile';
import {
  deleteBackendJson,
  getBackendJson,
  postBackendFormData,
  putBackendJson,
} from './client';
import {
  isBackendReviewListData,
  mapBackendPagination,
  mapBackendReviewToFeedItem,
} from './home';

const PROFILE_ENDPOINT = '/api/v1/users/profile';
const AVATAR_ENDPOINT = '/api/v1/users/avatar';
const MY_REVIEWS_ENDPOINT = '/api/v1/users/my_reviews';
const MY_LIKES_ENDPOINT = '/api/v1/users/my_likes';
const REVIEW_ENDPOINT = '/api/v1/reviews';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

export type ProfileReviewList = {
  items: ReviewFeedItem[];
  pagination: HomePagination;
};

type BackendProfile = {
  created_at: string;
  nickname: string;
  avatar: string;
  bio: string;
  city: string;
  like_count: number;
  receive_like_count: number;
  review_count: number;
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

function isBackendProfile(value: unknown): value is BackendProfile {
  return (
    isRecord(value) &&
    typeof value.created_at === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.avatar === 'string' &&
    typeof value.bio === 'string' &&
    typeof value.city === 'string' &&
    typeof value.like_count === 'number' &&
    typeof value.receive_like_count === 'number' &&
    typeof value.review_count === 'number'
  );
}

function formatJoinDate(createdAt: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(createdAt);
  if (!match?.[1] || !match[2]) {
    return '';
  }
  return appCopy.profilePage.joinDateTemplate(match[1], Number(match[2]));
}

function mapBackendProfile(data: BackendProfile): ProfileUser {
  return {
    nickname: data.nickname,
    avatar: data.avatar,
    bio: data.bio,
    city: data.city,
    joinDate: formatJoinDate(data.created_at),
    reviewsCount: data.review_count,
    likesReceived: data.receive_like_count,
    likesGiven: data.like_count,
  };
}

export async function getProfile(): Promise<AuthApiResult<ProfileUser>> {
  const result = await getBackendJson<unknown>(PROFILE_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendProfile(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: mapBackendProfile(result.data.data) };
}

export async function updateProfile(input: ProfileUpdateInput): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = {};
  if (input.nickname !== undefined) {
    body.nickname = input.nickname;
  }
  if (input.bio !== undefined) {
    body.bio = input.bio;
  }
  if (input.city !== undefined) {
    body.city = input.city;
  }

  const result = await putBackendJson<unknown>(PROFILE_ENDPOINT, body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: true };
}

export async function uploadAvatar(file: File): Promise<AuthApiResult<string>> {
  const formData = new FormData();
  formData.append('avatar', file);

  const result = await postBackendFormData<unknown>(AVATAR_ENDPOINT, formData);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  const data = result.data.data;
  if (isRecord(data) && typeof data.url === 'string' && data.url.length > 0) {
    return { ok: true, data: data.url };
  }
  return makeUnknownError();
}

function buildPagedEndpoint(base: string, page: number, size: number): string {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return `${base}?${params.toString()}`;
}

async function getReviewList(
  endpoint: string,
  page: number,
  size: number,
): Promise<AuthApiResult<ProfileReviewList>> {
  const result = await getBackendJson<unknown>(buildPagedEndpoint(endpoint, page, size));
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendReviewListData(result.data.data)) {
    return makeUnknownError();
  }
  const payload = result.data.data;
  return {
    ok: true,
    data: {
      items: payload.list.map(mapBackendReviewToFeedItem),
      pagination: mapBackendPagination(payload),
    },
  };
}

export function getMyReviews(
  page = DEFAULT_PAGE,
  size = DEFAULT_PAGE_SIZE,
): Promise<AuthApiResult<ProfileReviewList>> {
  return getReviewList(MY_REVIEWS_ENDPOINT, page, size);
}

export function getMyLikes(
  page = DEFAULT_PAGE,
  size = DEFAULT_PAGE_SIZE,
): Promise<AuthApiResult<ProfileReviewList>> {
  return getReviewList(MY_LIKES_ENDPOINT, page, size);
}

export async function deleteMyReview(id: string): Promise<AuthApiResult<true>> {
  const result = await deleteBackendJson<unknown>(`${REVIEW_ENDPOINT}/${encodeURIComponent(id)}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: true };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm exec vitest run src/libs/api/profile.test.ts`
Expected: PASS（9 个用例）。

- [ ] **Step 5: 提交**

```bash
git add src/types/profile.ts src/libs/api/profile.ts src/libs/api/profile.test.ts
git commit -m "feat(个人中心): profile adapter 接入真实接口与映射"
```

> 说明：本 Task 同时落定了 Task 3 的类型重写；`check:types` 仍会因组件 / mock 旧引用失败，将在 Task 6–11 修复后统一转绿。

---

## Task 5: next.config 远程图片白名单补 HTTPS

**Files:**
- Modify: `next.config.ts:14-21`

- [ ] **Step 1: 增加 https 模式** — 把 `remotePatterns` 改为同时允许 http / https：

```ts
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '192.168.10.7',
        port: '9000',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '192.168.10.7',
        port: '9000',
        pathname: '/**',
      },
    ],
```

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 与 Task 4 后一致（组件旧引用仍报错；本文件本身无新错误）。

- [ ] **Step 3: 提交**

```bash
git add next.config.ts
git commit -m "fix(个人中心): 允许 https 对象存储域名渲染头像"
```

---

## Task 6: 重写 ProfileUserCard（真实资料 + 三态）

**Files:**
- Modify: `src/app/(main)/profile/_components/ProfileUserCard.tsx`（整文件替换）

- [ ] **Step 1: 整文件替换** — 替换为：

```tsx
'use client';

import { Calendar, ChevronRight, Heart, MapPin, PenLine, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getProfile } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; user: ProfileUser };

function ProfileUserCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm"
    >
      <div className="flex animate-pulse items-center gap-4">
        <div className="size-20 shrink-0 rounded-full bg-sy-border" />
        <div className="flex flex-1 flex-col gap-3">
          <div className="h-5 w-24 rounded-sy-full bg-sy-border" />
          <div className="h-3 w-36 rounded-sy-full bg-sy-border" />
          <div className="h-3 w-full rounded-sy-full bg-sy-border" />
        </div>
      </div>
      <div className="mt-6 h-[72px] animate-pulse rounded-2xl bg-sy-primary/5" />
    </div>
  );
}

export function ProfileUserCard() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await getProfile();
    if (!mountedRef.current) {
      return;
    }
    setState(result.ok ? { status: 'ready', user: result.data } : { status: 'error' });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  if (state.status === 'loading') {
    return <ProfileUserCardSkeleton />;
  }

  if (state.status === 'error') {
    return (
      <div className="relative z-30 mx-4 -mt-16 flex flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-sy-sm">
        <p className="text-sm text-sy-text-secondary">{appCopy.profilePage.states.error}</p>
        <button
          className="inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          onClick={() => {
            void load();
          }}
          type="button"
        >
          {appCopy.profilePage.states.retry}
        </button>
      </div>
    );
  }

  const { user } = state;

  return (
    <div className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm">
      <Link aria-label={appCopy.profilePage.subpages.edit} className="flex items-center gap-4" href="/profile/edit">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm">
          <Image alt={user.nickname} className="object-cover" fill sizes="80px" src={user.avatar} />
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <div className="flex items-center justify-between">
            <h2 className="text-sy-title text-xl font-bold">{user.nickname}</h2>
            <ChevronRight className="size-5 text-sy-text/40" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sy-text/60">
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {user.city}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              {user.joinDate}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-sy-text/80">{user.bio}</p>
        </div>
      </Link>

      <div className="mt-6 flex items-center justify-around rounded-2xl bg-sy-primary/5 py-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <PenLine className="size-4 text-sy-primary/80" />
            {appCopy.profilePage.entries.myReviews.title}
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.reviewsCount}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <Heart className="size-4 text-sy-primary/80" />
            获赞
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesReceived}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <ThumbsUp className="size-4 text-sy-primary/80" />
            {appCopy.profilePage.entries.myLikes.title}
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesGiven}</div>
        </div>
      </div>
    </div>
  );
}
```

> 注：原文件「我的评价 / 获赞 / 我的点赞」是硬编码中文。本步把「我的评价 / 我的点赞」改走 `appCopy.profilePage.entries.*.title`；「获赞」暂保留为字面量（与现有 copy 未提供该 key 一致，避免引入新 key；如需收口在子系统②统一处理）。

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 该文件无错误（旧 mock/路由错误仍在，Task 11 清理）。

- [ ] **Step 3: 提交**

```bash
git add "src/app/(main)/profile/_components/ProfileUserCard.tsx"
git commit -m "feat(个人中心): 个人主页资料卡接入真实接口与错误重试态"
```

---

## Task 7: 重写 EditProfileForm（头像上传 + PUT 文本字段）

**Files:**
- Modify: `src/app/(main)/profile/_components/EditProfileForm.tsx`（整文件替换）

**说明：** 头像改为真实上传——隐藏 `input[type=file]`，选图即调 `uploadAvatar`（成功后同时更新 `avatar` 与基准 `initialUser.avatar`，使其不计入「未保存」脏态）；昵称 / 简介 / 城市经 `updateProfile` 走 PUT。保留原有昵称 / 简介 / 城市校验、脏态返回二次确认、卸载清理逻辑。

- [ ] **Step 1: 整文件替换** — 替换为：

```tsx
'use client';

import { Dialog, Toast } from 'antd-mobile';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getProfile, updateProfile, uploadAvatar } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 20;
const BIO_MAX = 150;
const CITY_MAX = 20;
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const AVATAR_ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);
// 允许中文 / 英文 / 数字 / 下划线 / 短横线
const NICKNAME_ALLOWED_RE = /^[一-龥A-Za-z0-9_-]+$/u;

type FormErrors = {
  nickname?: string;
  bio?: string;
  city?: string;
};

type ValidationCopy = typeof appCopy.profilePage.editPage.validation;

function getNicknameError(value: string, validation: ValidationCopy): string | undefined {
  const trimmed = value.trim();
  let error: string | undefined;
  if (trimmed.length === 0) {
    error = validation.nicknameRequired;
  } else if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
    error = validation.nicknameLength;
  } else if (!NICKNAME_ALLOWED_RE.test(trimmed)) {
    error = validation.nicknameForbiddenChar;
  }
  return error;
}

export function EditProfileForm() {
  const router = useRouter();
  const editCopy = appCopy.profilePage.editPage;
  const subpagesCopy = appCopy.profilePage.subpages;

  const [initialUser, setInitialUser] = useState<ProfileUser | null>(null);
  const [avatar, setAvatar] = useState('');
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const discardDialogPendingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    async function loadProfile() {
      const result = await getProfile();
      if (!mountedRef.current || !result.ok) {
        return;
      }
      setInitialUser(result.data);
      setAvatar(result.data.avatar);
      setNickname(result.data.nickname);
      setBio(result.data.bio);
      setCity(result.data.city);
    }

    void loadProfile();

    return () => {
      mountedRef.current = false;
      for (const id of saveTimersRef.current) {
        window.clearTimeout(id);
      }
      saveTimersRef.current = [];
    };
  }, []);

  const isDirty =
    initialUser !== null &&
    (nickname !== initialUser.nickname || bio !== initialUser.bio || city !== initialUser.city);

  const handlePickAvatar = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    if (!AVATAR_ALLOWED_TYPES.has(file.type)) {
      Toast.show({ icon: 'fail', content: editCopy.avatarTypeError });
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      Toast.show({ icon: 'fail', content: editCopy.avatarSizeError });
      return;
    }
    setUploadingAvatar(true);
    const result = await uploadAvatar(file);
    if (!mountedRef.current) {
      return;
    }
    setUploadingAvatar(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: editCopy.avatarUploadFailedToast });
      return;
    }
    setAvatar(result.data);
    setInitialUser((prev) => (prev ? { ...prev, avatar: result.data } : prev));
    Toast.show({ icon: 'success', content: editCopy.avatarUploadedToast });
  };

  const validateAll = (): FormErrors => {
    const next: FormErrors = {};
    const nicknameError = getNicknameError(nickname, editCopy.validation);
    if (nicknameError) {
      next.nickname = nicknameError;
    }
    if (bio.length > BIO_MAX) {
      next.bio = editCopy.validation.bioMax;
    }
    if (city.length > CITY_MAX) {
      next.city = editCopy.validation.cityMax;
    }
    return next;
  };

  const handleSave = async () => {
    if (!initialUser) {
      return;
    }
    const nextErrors = validateAll();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstError = nextErrors.nickname ?? nextErrors.bio ?? nextErrors.city;
      Toast.show({ icon: 'fail', content: firstError ?? '' });
      return;
    }
    setSaving(true);
    const result = await updateProfile({ nickname: nickname.trim(), bio, city });
    if (!mountedRef.current) {
      return;
    }
    setSaving(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: result.error.message });
      return;
    }
    setInitialUser((prev) =>
      prev ? { ...prev, nickname: nickname.trim(), bio, city } : prev,
    );
    Toast.show({ icon: 'success', content: editCopy.savedToast });
    const navTimer = window.setTimeout(() => {
      if (mountedRef.current) {
        router.back();
      }
    }, 600);
    saveTimersRef.current.push(navTimer);
  };

  const handleBack = async () => {
    if (!isDirty) {
      router.back();
      return;
    }
    if (discardDialogPendingRef.current) {
      return;
    }
    discardDialogPendingRef.current = true;
    try {
      const result = await Dialog.confirm({
        title: editCopy.discardConfirmTitle,
        content: editCopy.discardConfirmContent,
        confirmText: editCopy.discardConfirmOk,
        cancelText: editCopy.discardConfirmCancel,
      });
      if (result && mountedRef.current) {
        router.back();
      }
    } catch {
      // Dialog 关闭 / 异常视为放弃返回，保持当前编辑状态
    } finally {
      discardDialogPendingRef.current = false;
    }
  };

  if (!initialUser) {
    return (
      <div className="flex flex-1 flex-col">
        <ProfileSubpageHeader title={subpagesCopy.edit} />
        <section aria-hidden="true" className="flex flex-col gap-6 px-4 py-4">
          <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
          <div className="h-72 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader
        onBack={handleBack}
        rightSlot={
          <button
            className="text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={saving}
            onClick={handleSave}
            type="button"
          >
            {saving ? editCopy.savingAction : editCopy.saveAction}
          </button>
        }
        title={subpagesCopy.edit}
      />

      <section className="flex flex-col gap-6 px-4 py-4">
        <div className="flex flex-col items-center gap-3 rounded-sy-lg bg-sy-bg-card p-5 shadow-sy-sm">
          <p className="self-start text-sm font-medium text-sy-text">{editCopy.avatarLabel}</p>
          <button
            aria-label={editCopy.avatarChangeAction}
            className="relative size-20 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm disabled:opacity-60"
            disabled={uploadingAvatar}
            onClick={handlePickAvatar}
            type="button"
          >
            <Image alt={nickname} className="object-cover" fill sizes="80px" src={avatar} />
          </button>
          <button
            className="text-xs text-sy-primary transition-colors active:opacity-70 disabled:opacity-60"
            disabled={uploadingAvatar}
            onClick={handlePickAvatar}
            type="button"
          >
            {uploadingAvatar ? editCopy.avatarUploadingAction : editCopy.avatarChangeAction}
          </button>
          <p className="text-[11px] text-sy-text-placeholder">{editCopy.avatarHint}</p>
          <input
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={handleAvatarChange}
            ref={fileInputRef}
            type="file"
          />
        </div>

        <div className="flex flex-col gap-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-sy-text-secondary">{editCopy.fieldNickname}</span>
            <input
              className="rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={NICKNAME_MAX}
              onBlur={() => {
                const error = getNicknameError(nickname, editCopy.validation);
                setErrors((prev) => ({ ...prev, nickname: error }));
              }}
              onChange={(event) => {
                setNickname(event.target.value);
                if (errors.nickname) {
                  setErrors((prev) => ({ ...prev, nickname: undefined }));
                }
              }}
              placeholder={editCopy.fieldNicknamePlaceholder}
              type="text"
              value={nickname}
            />
            {errors.nickname ? (
              <span className="text-[11px] text-sy-error">{errors.nickname}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-sy-text-secondary">{editCopy.fieldBio}</span>
              <span className="text-[11px] text-sy-text-placeholder">
                {editCopy.bioCounterTemplate(bio.length, BIO_MAX)}
              </span>
            </div>
            <textarea
              className="min-h-20 resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm leading-6 text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={BIO_MAX}
              onBlur={() => {
                if (bio.length > BIO_MAX) {
                  setErrors((prev) => ({ ...prev, bio: editCopy.validation.bioMax }));
                }
              }}
              onChange={(event) => {
                setBio(event.target.value);
                if (errors.bio) {
                  setErrors((prev) => ({ ...prev, bio: undefined }));
                }
              }}
              placeholder={editCopy.fieldBioPlaceholder}
              value={bio}
            />
            {errors.bio ? <span className="text-[11px] text-sy-error">{errors.bio}</span> : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-sy-text-secondary">{editCopy.fieldCity}</span>
            <input
              className="rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={CITY_MAX}
              onChange={(event) => {
                setCity(event.target.value);
                if (errors.city) {
                  setErrors((prev) => ({ ...prev, city: undefined }));
                }
              }}
              placeholder={editCopy.fieldCityPlaceholder}
              type="text"
              value={city}
            />
            {errors.city ? <span className="text-[11px] text-sy-error">{errors.city}</span> : null}
          </label>
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 该文件无错误。

- [ ] **Step 3: 提交**

```bash
git add "src/app/(main)/profile/_components/EditProfileForm.tsx"
git commit -m "feat(个人中心): 编辑资料接入真实头像上传与资料保存"
```

---

## Task 8: 新建 ProfileReviewFeed 列表容器

**Files:**
- Create: `src/app/(main)/profile/_components/ProfileReviewFeed.tsx`

**职责：** 给定一个分页 fetcher 与一个 `renderItem`，负责首屏加载、触底加载更多（`IntersectionObserver`）、loading 骨架 / error 重试 / empty 插画 / 到底态。我的评价、我的点赞共用。

- [ ] **Step 1: 新建文件** — 写入：

```tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import type { ProfileReviewList } from '@/libs/api/profile';
import type { HomePagination, ReviewFeedItem } from '@/types/home';

type FeedStatus = 'loading' | 'error' | 'ready';

export type ProfileReviewFeedEmpty = {
  illustrationSrc: string;
  illustrationAlt: string;
  text: string;
  ctaHref: string;
  ctaLabel: string;
};

export type ProfileReviewFeedHandle = {
  removeItem: (id: string) => void;
};

export function ProfileReviewFeed(props: {
  fetchPage: (page: number) => Promise<import('@/types/auth').AuthApiResult<ProfileReviewList>>;
  renderItem: (item: ReviewFeedItem) => React.ReactNode;
  empty: ProfileReviewFeedEmpty;
  countTemplate: (count: number) => string;
  handleRef?: React.MutableRefObject<ProfileReviewFeedHandle | null>;
}) {
  const { fetchPage, renderItem, empty, countTemplate, handleRef } = props;
  const listStates = appCopy.profilePage.listStates;

  const [items, setItems] = useState<ReviewFeedItem[]>([]);
  const [pagination, setPagination] = useState<HomePagination | null>(null);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  const mountedRef = useRef(true);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadFirst = useCallback(async () => {
    setStatus('loading');
    const result = await fetchPage(1);
    if (!mountedRef.current) {
      return;
    }
    if (!result.ok) {
      setStatus('error');
      return;
    }
    setItems(result.data.items);
    setPagination(result.data.pagination);
    setStatus('ready');
  }, [fetchPage]);

  useEffect(() => {
    mountedRef.current = true;
    void loadFirst();
    return () => {
      mountedRef.current = false;
    };
  }, [loadFirst]);

  if (handleRef) {
    handleRef.current = {
      removeItem: (id: string) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
      },
    };
  }

  const loadMore = useCallback(async () => {
    if (!pagination?.hasMore || loadingMore) {
      return;
    }
    setLoadingMore(true);
    setLoadMoreError(false);
    const result = await fetchPage(pagination.page + 1);
    if (!mountedRef.current) {
      return;
    }
    setLoadingMore(false);
    if (!result.ok) {
      setLoadMoreError(true);
      return;
    }
    setItems((prev) => [...prev, ...result.data.items]);
    setPagination(result.data.pagination);
  }, [fetchPage, loadingMore, pagination]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || status !== 'ready' || !pagination?.hasMore) {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        void loadMore();
      }
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [loadMore, pagination, status]);

  if (status === 'loading') {
    return (
      <section aria-hidden="true" className="flex flex-col gap-3 px-4 py-4">
        <div className="h-3 w-20 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
        <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-sm text-sy-text-secondary">{listStates.loadError}</p>
        <button
          className="inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          onClick={() => {
            void loadFirst();
          }}
          type="button"
        >
          {listStates.retry}
        </button>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <Image
          alt={empty.illustrationAlt}
          className="h-auto w-56 max-w-full object-contain drop-shadow-sm"
          height={149}
          src={empty.illustrationSrc}
          width={224}
        />
        <p className="max-w-[260px] text-sm leading-6 text-sy-text-secondary">{empty.text}</p>
        <Link
          className="inline-flex h-10 items-center rounded-sy-full bg-sy-primary px-6 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          href={empty.ctaHref}
        >
          {empty.ctaLabel}
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 px-4 py-4">
      <p className="px-1 text-xs text-sy-text-secondary">{countTemplate(items.length)}</p>
      {items.map((item) => renderItem(item))}
      <div className="py-3 text-center text-xs text-sy-text-placeholder" ref={sentinelRef}>
        {loadingMore ? listStates.loadingMore : null}
        {loadMoreError ? (
          <button
            className="text-sy-primary"
            onClick={() => {
              void loadMore();
            }}
            type="button"
          >
            {listStates.loadError}
          </button>
        ) : null}
        {!(pagination?.hasMore ?? false) && !loadingMore ? listStates.noMore : null}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 该文件无错误。

- [ ] **Step 3: 提交**

```bash
git add "src/app/(main)/profile/_components/ProfileReviewFeed.tsx"
git commit -m "feat(个人中心): 新增评价列表容器（分页/空/错误态）"
```

---

## Task 9: 新建 MyReviewItem 并重写 MyReviewsList

**Files:**
- Create: `src/app/(main)/profile/_components/MyReviewItem.tsx`
- Modify: `src/app/(main)/profile/_components/MyReviewsList.tsx`（整文件替换）

- [ ] **Step 1: 新建 MyReviewItem（HomeReviewCard + 删除）** — 写入：

```tsx
'use client';

import { Trash2 } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { ReviewFeedItem } from '@/types/home';
import { HomeReviewCard } from '../../_home/HomeReviewCard';

export function MyReviewItem(props: { item: ReviewFeedItem; onDelete: (id: string) => void }) {
  const { item, onDelete } = props;
  return (
    <div className="relative">
      <HomeReviewCard item={item} />
      <button
        className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-sy-full bg-rose-50 px-3 py-1.5 text-xs text-rose-500 transition-colors active:bg-rose-100"
        onClick={() => {
          onDelete(item.id);
        }}
        type="button"
      >
        <Trash2 aria-hidden="true" className="size-3.5" strokeWidth={2} />
        {appCopy.profilePage.reviewsPage.deleteAction}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: 重写 MyReviewsList** — 整文件替换为：

```tsx
'use client';

import { Dialog, Toast } from 'antd-mobile';
import { useCallback, useRef } from 'react';
import { appCopy } from '@/content/copy';
import { deleteMyReview, getMyReviews } from '@/libs/api/profile';
import { ProfileReviewFeed, type ProfileReviewFeedHandle } from './ProfileReviewFeed';
import { MyReviewItem } from './MyReviewItem';

export function MyReviewsList() {
  const reviewsCopy = appCopy.profilePage.reviewsPage;
  const handleRef = useRef<ProfileReviewFeedHandle | null>(null);

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        const confirmed = await Dialog.confirm({
          title: reviewsCopy.deleteConfirmTitle,
          content: reviewsCopy.deleteConfirmContent,
          confirmText: reviewsCopy.deleteConfirmOk,
          cancelText: reviewsCopy.deleteConfirmCancel,
        });
        if (!confirmed) {
          return;
        }
        const result = await deleteMyReview(id);
        if (!result.ok) {
          Toast.show({ icon: 'fail', content: result.error.message });
          return;
        }
        handleRef.current?.removeItem(id);
        Toast.show({ icon: 'success', content: reviewsCopy.deletedToast });
      } catch {
        // Dialog 关闭 / 取消时保持当前列表
      }
    },
    [reviewsCopy],
  );

  return (
    <ProfileReviewFeed
      countTemplate={reviewsCopy.countTemplate}
      empty={{
        illustrationSrc: '/assets/illustrations/profile/profile-reviews-empty-cartoon-b.webp',
        illustrationAlt: reviewsCopy.emptyIllustrationAlt,
        text: reviewsCopy.empty,
        ctaHref: '/publish',
        ctaLabel: reviewsCopy.publishCta,
      }}
      fetchPage={(page) => getMyReviews(page)}
      handleRef={handleRef}
      renderItem={(item) => <MyReviewItem item={item} key={item.id} onDelete={handleDelete} />}
    />
  );
}
```

- [ ] **Step 3: 校验类型**

Run: `pnpm run check:types`
Expected: 这两文件无错误。

- [ ] **Step 4: 提交**

```bash
git add "src/app/(main)/profile/_components/MyReviewItem.tsx" "src/app/(main)/profile/_components/MyReviewsList.tsx"
git commit -m "feat(个人中心): 我的评价接入真实接口（复用首页卡片+删除）"
```

---

## Task 10: 重写 MyLikesList

**Files:**
- Modify: `src/app/(main)/profile/_components/MyLikesList.tsx`（整文件替换）

- [ ] **Step 1: 整文件替换** — 替换为：

```tsx
'use client';

import { appCopy } from '@/content/copy';
import { getMyLikes } from '@/libs/api/profile';
import { HomeReviewCard } from '../../_home/HomeReviewCard';
import { ProfileReviewFeed } from './ProfileReviewFeed';

export function MyLikesList() {
  const likesCopy = appCopy.profilePage.likesPage;

  return (
    <ProfileReviewFeed
      countTemplate={likesCopy.countTemplate}
      empty={{
        illustrationSrc: '/assets/illustrations/profile/profile-likes-empty-cartoon-b.webp',
        illustrationAlt: likesCopy.emptyIllustrationAlt,
        text: likesCopy.empty,
        ctaHref: '/',
        ctaLabel: likesCopy.goExplore,
      }}
      fetchPage={(page) => getMyLikes(page)}
      renderItem={(item) => <HomeReviewCard item={item} key={item.id} />}
    />
  );
}
```

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 该文件无错误。

- [ ] **Step 3: 提交**

```bash
git add "src/app/(main)/profile/_components/MyLikesList.tsx"
git commit -m "feat(个人中心): 我的点赞接入真实接口（复用首页卡片）"
```

---

## Task 11: 删除 mock 层并做全量验证

**Files:**
- Delete: `src/app/(main)/profile/_components/MyReviewCard.tsx`
- Delete: `src/app/(main)/profile/_components/LikedReviewCard.tsx`
- Delete: `src/content/mock/profile.ts`
- Delete: `src/app/api/profile/route.ts`
- Delete: `src/app/api/profile/reviews/route.ts`
- Delete: `src/app/api/profile/reviews/[id]/route.ts`
- Delete: `src/app/api/profile/likes/route.ts`
- Delete: `src/app/api/profile/likes/[id]/route.ts`

- [ ] **Step 1: 删除被取代的组件、mock 数据与 mock 路由**

```bash
git rm "src/app/(main)/profile/_components/MyReviewCard.tsx" \
  "src/app/(main)/profile/_components/LikedReviewCard.tsx" \
  "src/content/mock/profile.ts" \
  "src/app/api/profile/route.ts" \
  "src/app/api/profile/reviews/route.ts" \
  "src/app/api/profile/reviews/[id]/route.ts" \
  "src/app/api/profile/likes/route.ts" \
  "src/app/api/profile/likes/[id]/route.ts"
```

- [ ] **Step 2: 确认无残留引用**

Run: `pnpm exec rg "content/mock/profile|/api/profile|MyReviewCard|LikedReviewCard|getProfileOverview|getMyLikedReviews|unlikeReview" src`
Expected: 无命中（若有命中，按提示清理引用方）。

- [ ] **Step 3: 类型检查**

Run: `pnpm run check:types`
Expected: PASS（全绿）。

- [ ] **Step 4: 全量测试**

Run: `pnpm run test`
Expected: PASS（含改写后的 `home.test.ts` / `profile.test.ts`）。

- [ ] **Step 5: 定向质量门**

Run: `pnpm exec ultracite check --type-aware --type-check "src/libs/api/profile.ts" "src/libs/api/home.ts" "src/app/(main)/profile/_components/ProfileUserCard.tsx" "src/app/(main)/profile/_components/EditProfileForm.tsx" "src/app/(main)/profile/_components/ProfileReviewFeed.tsx" "src/app/(main)/profile/_components/MyReviewItem.tsx" "src/app/(main)/profile/_components/MyReviewsList.tsx" "src/app/(main)/profile/_components/MyLikesList.tsx"`
Expected: PASS（本模块本次改动文件）。

- [ ] **Step 6: 文案硬编码扫描**

Run: `pnpm exec rg "[一-鿿]" "src/app/(main)/profile/_components/ProfileReviewFeed.tsx" "src/app/(main)/profile/_components/MyReviewItem.tsx" "src/app/(main)/profile/_components/MyReviewsList.tsx" "src/app/(main)/profile/_components/MyLikesList.tsx"`
Expected: 仅命中注释（无用户可见中文字面量；`ProfileUserCard` 的「获赞」字面量为已知保留项，见 Task 6 注）。

- [ ] **Step 7: 提交**

```bash
git add -A
git commit -m "chore(个人中心): 删除 profile mock 路由/数据/旧组件"
```

---

## Self-Review（已核对）

- **Spec 覆盖**：Phase 1（profile/edit/avatar + remotePatterns，Task 4/5/6/7）、Phase 2（my_reviews/my_likes + 分页 + 删除 + 空态插图，Task 8/9/10）、mock 清理（Task 11）、mapper 复用与扩展（Task 1）、文案（Task 2）、类型（Task 3）。账号与安全（Phase 3–5）明确不在本计划，归子系统②。
- **占位扫描**：无 TODO / TBD；每个改代码步骤含完整代码。
- **类型一致性**：adapter 导出 `getProfile/updateProfile/uploadAvatar/getMyReviews/getMyLikes/deleteMyReview/ProfileReviewList`，组件与测试引用一致；`ProfileUser` 字段（nickname/avatar/bio/city/joinDate/reviewsCount/likesReceived/likesGiven）在类型、mapper、卡片、测试间一致；`ProfileReviewFeed` 的 `fetchPage` 签名与 `getMyReviews/getMyLikes` 返回 `AuthApiResult<ProfileReviewList>` 一致。
- **已知保留项**：`ProfileUserCard` 的「获赞」为字面量（现有 copy 无对应 key，避免新增；可在子系统②统一收口）。
- **验证缺口**：组件交互（上传 / 删除 / 触底分页 / 错误重试）无单测，按现有项目惯例靠 `check:types` + 真机 / Playwright 验收（移动端验收属阶段计划 Phase 7，不在本实现计划）。
