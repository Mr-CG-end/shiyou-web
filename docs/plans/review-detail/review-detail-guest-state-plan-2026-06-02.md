# 评价详情·游客态处理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复评价详情页游客（未登录）态：游客能正常翻页评论、不再被误弹"操作失败"，登录态判定即时化。

**Architecture:** 评价详情 server component（`page.tsx`）已用匿名请求拿到详情+首页评论（实测后端无需鉴权即可读，且返回 `images`/`cover_image`）。问题是 server 端算好的评论分页元数据没有透传给 client，导致游客 `hasMore` 恒 false；同时 client 的 `isViewerContextReady` 初始为 false，未利用"游客身份同步可知 + 已做用户缓存"这一事实。本计划只做三处外科手术：①把分页透传给 client；②用一个纯函数同步判定 viewer 是否就绪；③给"确认登录状态中"配正确文案。**不改动** client useEffect 里 `if (!currentUser) return` 的鉴权重拉逻辑（对游客是正确的）。

**Tech Stack:** Next.js App Router (RSC) · React 19 · TypeScript · antd-mobile · Vitest · 集中文案 `src/content/copy.ts`

**实测基线（2026-06-02，匿名 curl `http://192.168.10.7:9090`）：**
- `GET /api/v1/reviews/1` → 200，含 `images[]` + `cover_image`，`comment_count=9`，`verified_status=2`，`user_reaction=null`。
- `GET /api/v1/review/1/comments?page=1&size=20` → 200，`{ list, total:4, page:1, size:20, total_page:1 }`，`list` 为一级评论、内嵌 `replies[]`、回复带 `reply_to`，部分 `user` 为 `null`。
- 即：评论读、详情读**均匿名可用**；`total` 为一级评论数；后端已分页。

---

## File Structure

| 文件 | 责任 | 本计划改动 |
|---|---|---|
| `src/app/(main)/review/[id]/page.tsx` | 详情 server component，匿名拉详情+评论并算初始态 | 透传 `initialCommentPagination` |
| `src/app/(main)/review/[id]/review-detail-auth.ts` | 纯函数：viewer 身份/owner 判定（已被单测覆盖） | 新增 `isReviewViewerReady` 纯函数 |
| `src/app/(main)/review/[id]/review-detail-auth.test.ts` | 上者单测 | 新增 `isReviewViewerReady` 用例 |
| `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx` | 详情交互 client | 用 `isReviewViewerReady` 初始化 ready；not-ready 改用新文案 |
| `src/content/copy.ts` | 集中中文文案 | `reviewDetailPage` 下新增 `checkingAuthToast` |

---

## Task 1：把服务端算好的评论分页透传给 client（修复游客翻页）

**Files:**
- Modify: `src/app/(main)/review/[id]/page.tsx`

**背景：** `getReviewComments` 返回 `{ comments, pagination, total }`（见 `src/libs/api/review-detail.ts:321-363`，`ReviewCommentsPagination` 已 export）。当前 `page.tsx` 只用了 `comments`/`total`，丢弃 `pagination`，也没把 `initialCommentPagination` 传给已经接收该 prop 的 `ReviewDetailClient`（`ReviewDetailClient.tsx:183`、`197-202`）。游客的 client useEffect 不会重拉评论，于是 `commentPagination` 永远停在默认 `hasMore:false`。

- [ ] **Step 1: 在 import 区补 `ReviewCommentsPagination` 类型**

把 `page.tsx` 顶部的

```ts
import { getReviewComments, getReviewDetail } from '@/libs/api/review-detail';
```

改为

```ts
import type { ReviewCommentsPagination } from '@/libs/api/review-detail';
import { getReviewComments, getReviewDetail } from '@/libs/api/review-detail';
```

- [ ] **Step 2: 声明 `initialCommentPagination` 并在评论命中时赋值**

把 `ReviewDetailPage` 函数体里这段

```ts
  let initialData: ReviewDetailData | undefined;
  let resolvedStatus: ReviewDetailStatus = 'empty';

  if (/^\d+$/.test(id)) {
    const [detailResult, commentsResult] = await Promise.all([
      getReviewDetail(id),
      getReviewComments(id),
    ]);

    if (!detailResult.ok) {
      resolvedStatus = 'error';
    } else if (detailResult.data === null) {
      resolvedStatus = 'empty';
    } else {
      const comments = commentsResult.ok ? commentsResult.data.comments : [];
      const commentsCount = commentsResult.ok
        ? commentsResult.data.total
        : detailResult.data.metrics.commentsCount;
      initialData = {
        ...detailResult.data,
        metrics: {
          ...detailResult.data.metrics,
          commentsCount,
        },
        comments,
      };
      resolvedStatus = 'normal';
    }
  }
```

改为（仅新增 `initialCommentPagination` 声明与赋值，其余不动）

```ts
  let initialData: ReviewDetailData | undefined;
  let initialCommentPagination: ReviewCommentsPagination | undefined;
  let resolvedStatus: ReviewDetailStatus = 'empty';

  if (/^\d+$/.test(id)) {
    const [detailResult, commentsResult] = await Promise.all([
      getReviewDetail(id),
      getReviewComments(id),
    ]);

    if (!detailResult.ok) {
      resolvedStatus = 'error';
    } else if (detailResult.data === null) {
      resolvedStatus = 'empty';
    } else {
      const comments = commentsResult.ok ? commentsResult.data.comments : [];
      const commentsCount = commentsResult.ok
        ? commentsResult.data.total
        : detailResult.data.metrics.commentsCount;
      if (commentsResult.ok) {
        initialCommentPagination = commentsResult.data.pagination;
      }
      initialData = {
        ...detailResult.data,
        metrics: {
          ...detailResult.data.metrics,
          commentsCount,
        },
        comments,
      };
      resolvedStatus = 'normal';
    }
  }
```

- [ ] **Step 3: 把 `initialCommentPagination` 传进 `ReviewDetailClient`**

把 return 里的

```tsx
  return (
    <ReviewDetailClient
      initialData={initialData}
      initialSheet={initialSheet}
      reviewId={id}
      status={status}
    />
  );
```

改为

```tsx
  return (
    <ReviewDetailClient
      initialCommentPagination={initialCommentPagination}
      initialData={initialData}
      initialSheet={initialSheet}
      reviewId={id}
      status={status}
    />
  );
```

- [ ] **Step 4: 类型与既有单测验证**

Run: `pnpm run check:types`
Expected: 无错误（`ReviewCommentsPagination` 与 prop 类型匹配）。

Run: `pnpm run test src/libs/api/review-detail.test.ts`
Expected: PASS（适配层已断言 `getReviewComments` 返回 `pagination`，本任务只是把它透传，无需新增适配层测试）。

> 验证缺口（如实记录）：`page.tsx` 是异步 RSC，本仓库未为其建测试装置，故本步不新增 RSC 单测。行为正确性由"类型匹配 + 适配层已测 + Task 1 仅做数据透传"共同保证；上线前请在浏览器以游客身份打开一条评论 >20 的评价，确认能点"加载更多"。

- [ ] **Step 5: Commit**

```bash
git add "src/app/(main)/review/[id]/page.tsx"
git commit -m "fix(review-detail): 透传服务端评论分页修复游客翻页"
```

---

## Task 2：同步判定 viewer 是否就绪（消除游客被误挡/误弹）

**Files:**
- Modify: `src/app/(main)/review/[id]/review-detail-auth.ts`
- Test: `src/app/(main)/review/[id]/review-detail-auth.test.ts`
- Modify: `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx:217`

**背景：** 无 session 必定是游客，身份同步可知；已缓存的用户（`getCachedCurrentUser()`）身份也已知。仅"已登录但 profile 尚未缓存"才需等异步确认 owner 身份。当前一律初始 `false`，导致游客在异步落定前点赞被 `ensureAuthenticated` 当成 not-ready 拦截并弹错误文案。

- [ ] **Step 1: 写失败测试**

在 `src/app/(main)/review/[id]/review-detail-auth.test.ts` 顶部 import 增加 `isReviewViewerReady`：

```ts
import {
  getReviewDetailCurrentUserId,
  isReviewViewerReady,
  resolveReviewDetailViewerContext,
} from './review-detail-auth';
```

并在文件末尾 `describe('review detail auth helpers', ...)` 之后追加：

```ts
describe('isReviewViewerReady', () => {
  it('treats a guest with no session as immediately ready', () => {
    expect(isReviewViewerReady(null)).toBe(true);
  });

  it('treats a session with a cached profile as ready', () => {
    expect(isReviewViewerReady(makeSession({ user_id: 2 }), { id: '2' })).toBe(true);
  });

  it('waits when a logged-in session has no cached profile yet', () => {
    expect(isReviewViewerReady(makeSession({ user_id: 2 }), null)).toBe(false);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm run test src/app/\(main\)/review/\[id\]/review-detail-auth.test.ts`
Expected: FAIL，报 `isReviewViewerReady is not a function` / 无此导出。

- [ ] **Step 3: 实现纯函数**

在 `src/app/(main)/review/[id]/review-detail-auth.ts` 末尾（`resolveReviewDetailViewerContext` 之后）新增：

```ts
// 同步判定 viewer 身份是否已可确定：
// 无 session 必为游客（同步可知）；已缓存 profile 也已知。
// 仅"已登录但 profile 未缓存"需等待异步确认 owner 身份。
export function isReviewViewerReady(
  session: Pick<AuthSession, 'token' | 'user'> | null | undefined,
  cachedUser?: Pick<ProfileUser, 'id'> | null,
): boolean {
  return !session || cachedUser != null;
}
```

- [ ] **Step 4: 运行确认通过**

Run: `pnpm run test src/app/\(main\)/review/\[id\]/review-detail-auth.test.ts`
Expected: PASS（含新增 3 个用例）。

- [ ] **Step 5: 在 client 用它初始化 `isViewerContextReady`**

在 `ReviewDetailClient.tsx` 把 import

```ts
import { resolveReviewDetailViewerContext } from '../review-detail-auth';
```

改为

```ts
import { isReviewViewerReady, resolveReviewDetailViewerContext } from '../review-detail-auth';
```

并把（约 217 行）

```ts
  const [isViewerContextReady, setIsViewerContextReady] = useState(false);
```

改为

```ts
  const [isViewerContextReady, setIsViewerContextReady] = useState(() =>
    isReviewViewerReady(getSession(), getCachedCurrentUser()),
  );
```

> 不改 useEffect 里的 `setIsViewerContextReady(true)` 与 `if (!currentUser) return`：异步落定后仍会把 ready 置 true（对"已登录未缓存"场景生效），游客分支保持跳过鉴权重拉是正确的。

- [ ] **Step 6: 类型 + lint + 全量相关测试**

Run: `pnpm run check:types && pnpm run lint`
Expected: 均无错误。

Run: `pnpm run test src/app/\(main\)/review`
Expected: PASS。

- [ ] **Step 7: Commit**

```bash
git add "src/app/(main)/review/[id]/review-detail-auth.ts" "src/app/(main)/review/[id]/review-detail-auth.test.ts" "src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx"
git commit -m "fix(review-detail): 游客与缓存用户即时就绪避免误拦互动"
```

---

## Task 3：not-ready 文案改为"正在确认登录状态"（停止误用失败文案）

**Files:**
- Modify: `src/content/copy.ts`（`reviewDetailPage`，约 720 行 `actionPendingToast` 处）
- Modify: `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx:260`、`:601`

**背景：** `actionPendingToast` 文案是"操作失败，请稍后重试"，作为各写接口失败兜底**正确**，应保留。但 `ensureAuthenticated`、`handleMoreActions` 在 `!isViewerContextReady`（仅"已登录未缓存"瞬间会命中）也弹它，语义错。Task 2 后游客已不会命中此分支，此处为"已登录未缓存"窗口补正确文案。遵循集中文案约定（chinese-copy-management）。

- [ ] **Step 1: 在 `copy.ts` 的 `reviewDetailPage` 新增文案键**

定位 `src/content/copy.ts` 中（约 720 行）：

```ts
    actionPendingToast: '操作失败，请稍后重试',
    deletedToast: '评价已删除',
```

改为（在其后新增一行，不动既有键）：

```ts
    actionPendingToast: '操作失败，请稍后重试',
    checkingAuthToast: '正在确认登录状态，请稍候',
    deletedToast: '评价已删除',
```

- [ ] **Step 2: 在 client 两处 not-ready 分支改用新文案**

在 `ReviewDetailClient.tsx` 的 `ensureAuthenticated`（约 258-268 行）：

```ts
  const ensureAuthenticated = () => {
    if (!isViewerContextReady) {
      Toast.show({ content: copy.actionPendingToast });
      return false;
    }
```

把该分支文案改为：

```ts
  const ensureAuthenticated = () => {
    if (!isViewerContextReady) {
      Toast.show({ content: copy.checkingAuthToast });
      return false;
    }
```

在 `handleMoreActions`（约 599-603 行）：

```ts
  const handleMoreActions = () => {
    if (!isViewerContextReady) {
      Toast.show({ content: copy.actionPendingToast });
      return;
    }
```

改为：

```ts
  const handleMoreActions = () => {
    if (!isViewerContextReady) {
      Toast.show({ content: copy.checkingAuthToast });
      return;
    }
```

> 注意：仅改这两处 not-ready 分支。其余 `copy.actionPendingToast` 调用都是真实失败兜底，**保持不变**。

- [ ] **Step 3: 类型 + lint + 测试**

Run: `pnpm run check:types && pnpm run lint`
Expected: 无错误（`copy` 强类型，新键缺失会被 tsc 捕获）。

Run: `pnpm run test src/app/\(main\)/review`
Expected: PASS。

- [ ] **Step 4: 确认无散落硬编码**

Run: `pnpm run lint`
Expected: 通过（新文案集中在 `copy.ts`，无组件内中文字面量）。

- [ ] **Step 5: Commit**

```bash
git add src/content/copy.ts "src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx"
git commit -m "fix(review-detail): 确认登录状态中改用专用提示文案"
```

---

## 不在本计划内（已知、与游客态无关的后续项）

执行者请勿在本计划中顺手改动以下项，单独评估：

1. **评论计数与回复增减口径不一致**：`commentsCount` 以一级 `total` 初始化（产品确认用一级数），但发/删**回复**时也对它 ±1（`ReviewDetailClient.tsx:513`、`522`、`650-690`），会让一级计数漂移。修法是发/删回复时不动 `commentsCount`，需单独改并补测试。
2. **删除评论成功文案错位**：`ReviewDetailClient.tsx:712` 复用 `appCopy.profilePage.reviewsPage.deletedToast`（"评价已删除"），删的是评论应为"评论已删除"。需在 `copy.reviewDetailPage.comments` 增 `commentDeletedToast` 后替换。
3. **`review-detail-phase-plan.md` 契约描述过时**：仍写评论返回 `data.comments`（空为 null）并把分页列为"待确认"；实测已是 `data.list` + `total/page/size/total_page`，代码与实测一致。建议更新该文档 Phase C / 待确认清单 / R2、R3，避免后人按旧契约改坏。

---

## Self-Review

- **Spec coverage：** 游客翻页 → Task 1；游客被误挡/误弹 → Task 2；not-ready 文案 → Task 3。三点全覆盖。
- **Placeholder scan：** 无 TBD/TODO；每个改动步骤均给出完整前后代码。
- **Type consistency：** `ReviewCommentsPagination`（review-detail.ts export）、`isReviewViewerReady(session, cachedUser)` 签名与 `ReviewDetailClient` 调用、`copy.checkingAuthToast` 键名在各任务间一致。
- **验证缺口：** 仅 Task 1 缺自动化（RSC 无测试装置），已在 Task 1 Step 4 标注并给出手动验收路径；Task 2/3 均有单测或类型保障。
