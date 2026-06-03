# Page Data Cache Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a unified server-data cache so returning to home, search, review detail, store detail, and profile-like pages can show cached data immediately instead of refetching from blank states every time.

**Architecture:** Use TanStack Query as the page data cache for backend data, while keeping global store/context limited to UI state and current-user display needs. Keep existing API adapter functions as the source of truth; new query hooks wrap those adapters with typed cache keys, stale times, and mutation synchronization.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Vitest, `@tanstack/react-query`.

---

## Scope And Decisions

- Do not put all page API data into Zustand/Redux/global store.
- Use TanStack Query for backend data cache, request dedupe, stale refresh, pagination, and mutation cache updates.
- Keep the existing `src/libs/auth/current-user.ts` cache as the low-level current-user fetcher.
- Add a top-level client provider once, then migrate pages incrementally.
- Preserve current API adapters in `src/libs/api/*`; do not rewrite backend mapping logic.
- First implementation batch covers:
  - Home review feed
  - Search review/shop results
  - Review detail and comments
  - Store detail and store reviews
  - Profile liked reviews
- Leave publish form drafts and purely local UI state out of this plan.

## File Structure

- Create: `src/components/providers/QueryProvider.tsx`
  - Owns the app-level `QueryClient`.
  - Sets default stale/cache behavior.
  - Provides React Query Devtools only if intentionally added later; do not add now.
- Modify: `src/app/layout.tsx`
  - Wraps app children with `QueryProvider`.
- Create: `src/libs/query/keys.ts`
  - Central query key builders.
  - Keeps cache keys stable and discoverable.
- Create: `src/libs/query/options.ts`
  - Shared stale time constants.
  - Keeps page-specific cache duration explicit.
- Create: `src/libs/query/review-cache.ts`
  - Shared helpers for updating review interaction state across cached home/search/detail/profile lists.
- Create: `src/libs/query/use-home-snapshot.ts`
  - Hook wrapper for `getHomeSnapshot`.
- Create: `src/libs/query/use-search-results.ts`
  - Hook wrapper for `getSearchResults`.
- Create: `src/libs/query/use-review-detail.ts`
  - Hook wrapper for `getReviewDetail`, `getReviewComments`, `voteReview`, comment mutations.
- Create: `src/libs/query/use-store-detail.ts`
  - Hook wrapper for `getStoreDetail` and `getStoreReviews`.
- Create: `src/libs/query/use-profile-likes.ts`
  - Hook wrapper for `getMyLikes`.
- Modify: `src/app/(main)/_home/HomeDataContext.tsx`
  - Replace direct refetch flow with query-backed data state while preserving existing reducer where it still models UI state.
- Modify: `src/app/(main)/search/page.tsx`
  - Replace direct fetch state with query-backed search results.
- Modify: `src/app/(main)/review/[id]/page.tsx`
  - Keep SSR initial data fetch for first paint.
  - Pass initial data into client query hydration props.
- Modify: `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx`
  - Use query hooks for detail, comments, vote, comment like, and load-more.
- Modify: `src/app/(main)/store/[id]/page.tsx`
  - Keep SSR store detail first paint.
  - Pass initial store detail into client query hydration props.
- Modify: `src/app/(main)/store/[id]/_components/StoreDetailClient.tsx`
  - Use query hooks for store reviews pagination.
- Modify: `src/app/(main)/profile/_components/MyLikesList.tsx`
  - Use query-backed profile likes or a shared paginated list hook.
- Test: add or update focused Vitest coverage near each hook/page helper.

---

## Task 1: Add TanStack Query Dependency And Provider

**Files:**
- Modify: `package.json`
- Create: `src/components/providers/QueryProvider.tsx`
- Modify: `src/app/layout.tsx`
- Test: `src/components/providers/QueryProvider.test.tsx`

- [ ] **Step 1: Install dependency**

Run:

```bash
pnpm add @tanstack/react-query
```

Expected:

```text
dependencies include @tanstack/react-query
pnpm-lock.yaml updated
```

- [ ] **Step 2: Create provider**

Create `src/components/providers/QueryProvider.tsx`:

```tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function QueryProvider(props: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            gcTime: 5 * 60 * 1000,
            refetchOnMount: false,
            refetchOnReconnect: true,
            refetchOnWindowFocus: false,
            staleTime: 30 * 1000,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{props.children}</QueryClientProvider>;
}
```

- [ ] **Step 3: Wrap root layout**

Modify `src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import 'antd-mobile/es/global';
import '@/styles/global.css';
import { AntdMobileReact19Patch } from '@/components/providers/AntdMobileReact19Patch';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AppConfig } from '@/utils/AppConfig';

export const metadata: Metadata = {
  title: AppConfig.name,
  description: AppConfig.description,
};

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <AntdMobileReact19Patch />
        <QueryProvider>{props.children}</QueryProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Add smoke test**

Create `src/components/providers/QueryProvider.test.tsx`:

```tsx
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QueryProvider } from './QueryProvider';

describe('QueryProvider', () => {
  it('renders children', () => {
    expect(renderToString(<QueryProvider>cache ready</QueryProvider>)).toContain('cache ready');
  });
});
```

- [ ] **Step 5: Verify provider**

Run:

```bash
pnpm run test -- src/components/providers/QueryProvider.test.tsx
```

Expected:

```text
PASS src/components/providers/QueryProvider.test.tsx
```

---

## Task 2: Add Query Keys And Cache Policy

**Files:**
- Create: `src/libs/query/keys.ts`
- Create: `src/libs/query/options.ts`
- Test: `src/libs/query/keys.test.ts`

- [ ] **Step 1: Create cache policy constants**

Create `src/libs/query/options.ts`:

```ts
export const QUERY_STALE_TIME = {
  comments: 30 * 1000,
  currentUser: 5 * 60 * 1000,
  homeFeed: 60 * 1000,
  profileList: 60 * 1000,
  reviewDetail: 2 * 60 * 1000,
  searchResults: 60 * 1000,
  storeDetail: 5 * 60 * 1000,
  storeReviews: 60 * 1000,
} as const;
```

- [ ] **Step 2: Create stable query keys**

Create `src/libs/query/keys.ts`:

```ts
import type { HomeSnapshotQuery } from '@/types/home';
import type { SearchResultType, SearchReviewSort } from '@/types/search';

export type StoreReviewsQuery = {
  page: number;
  size: number;
};

export type SearchResultsQuery = {
  keyword: string;
  page: number;
  size: number;
  sort?: SearchReviewSort;
  tab: SearchResultType;
};

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entryValue]) => entryValue !== undefined && entryValue !== '')
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([entryKey, entryValue]) => [entryKey, normalizeValue(entryValue)]),
    );
  }
  return value;
}

export const queryKeys = {
  comments: (reviewId: string, page: number, size: number) =>
    ['review-comments', reviewId, page, size] as const,
  currentUser: () => ['current-user'] as const,
  homeSnapshot: (query: HomeSnapshotQuery) => ['home-snapshot', normalizeValue(query)] as const,
  profileLikes: (page: number, size: number) => ['profile-likes', page, size] as const,
  reviewDetail: (reviewId: string) => ['review-detail', reviewId] as const,
  searchResults: (query: SearchResultsQuery) => ['search-results', normalizeValue(query)] as const,
  storeDetail: (storeId: string) => ['store-detail', storeId] as const,
  storeReviews: (storeId: string, query: StoreReviewsQuery) =>
    ['store-reviews', storeId, normalizeValue(query)] as const,
} as const;
```

- [ ] **Step 3: Test key normalization**

Create `src/libs/query/keys.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('queryKeys', () => {
  it('normalizes object key order', () => {
    expect(queryKeys.homeSnapshot({ page: 1, size: 20, sort: 'latest' })).toEqual(
      queryKeys.homeSnapshot({ size: 20, sort: 'latest', page: 1 }),
    );
  });

  it('drops empty and undefined values from query keys', () => {
    expect(queryKeys.searchResults({ keyword: '食堂', page: 1, size: 20, tab: 'review' })).toEqual(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        size: 20,
        sort: undefined,
        tab: 'review',
      }),
    );
  });
});
```

- [ ] **Step 4: Verify keys**

Run:

```bash
pnpm run test -- src/libs/query/keys.test.ts
```

Expected:

```text
PASS src/libs/query/keys.test.ts
```

---

## Task 3: Wrap Home Feed With Query Cache

**Files:**
- Create: `src/libs/query/use-home-snapshot.ts`
- Modify: `src/app/(main)/_home/HomeDataContext.tsx`
- Test: `src/libs/query/use-home-snapshot.test.ts`

- [ ] **Step 1: Add hook test with adapter mock**

Create `src/libs/query/use-home-snapshot.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('home snapshot query contract', () => {
  it('uses the home snapshot key for category and page params', () => {
    expect(queryKeys.homeSnapshot({ category: 'canteen', page: 1, size: 20 })).toEqual([
      'home-snapshot',
      { category: 'canteen', page: 1, size: 20 },
    ]);
  });
});
```

- [ ] **Step 2: Create home query hook**

Create `src/libs/query/use-home-snapshot.ts`:

```ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getHomeSnapshot } from '@/libs/api/home';
import type { HomeSnapshotQuery } from '@/types/home';
import { queryKeys } from './keys';
import { QUERY_STALE_TIME } from './options';

export function useHomeSnapshotQuery(query: HomeSnapshotQuery) {
  return useQuery({
    queryFn: () => getHomeSnapshot(query),
    queryKey: queryKeys.homeSnapshot(query),
    staleTime: QUERY_STALE_TIME.homeFeed,
  });
}
```

- [ ] **Step 3: Update home data context**

Modify `src/app/(main)/_home/HomeDataContext.tsx` so the direct call to `getHomeSnapshot(...)` is replaced by `useHomeSnapshotQuery(readyQuery)`.

Use this behavior:

```ts
const snapshotQuery = useHomeSnapshotQuery(readyQuery);
```

Then map query states:

```ts
const isInitialLoading = snapshotQuery.isLoading && !snapshotQuery.data;
const isRefreshing = snapshotQuery.isFetching && Boolean(snapshotQuery.data);
const hasError = snapshotQuery.isError || snapshotQuery.data?.ok === false;
```

Keep the existing reducer if it still controls selected category, filters, and UI state. Do not move filter state into Query.

- [ ] **Step 4: Verify home tests**

Run:

```bash
pnpm run test -- src/libs/query/use-home-snapshot.test.ts src/libs/api/home.test.ts
```

Expected:

```text
PASS src/libs/query/use-home-snapshot.test.ts
PASS src/libs/api/home.test.ts
```

---

## Task 4: Wrap Search Results With Query Cache

**Files:**
- Create: `src/libs/query/use-search-results.ts`
- Modify: `src/app/(main)/search/page.tsx`
- Test: `src/libs/query/use-search-results.test.ts`

- [ ] **Step 1: Add search key test**

Create `src/libs/query/use-search-results.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('search results query contract', () => {
  it('keys results by keyword tab sort and pagination', () => {
    expect(
      queryKeys.searchResults({
        keyword: '麻辣烫',
        page: 2,
        size: 20,
        sort: 'latest',
        tab: 'review',
      }),
    ).toEqual([
      'search-results',
      { keyword: '麻辣烫', page: 2, size: 20, sort: 'latest', tab: 'review' },
    ]);
  });
});
```

- [ ] **Step 2: Create search query hook**

Create `src/libs/query/use-search-results.ts`:

```ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getSearchResults } from '@/libs/api/search';
import { queryKeys, type SearchResultsQuery } from './keys';
import { QUERY_STALE_TIME } from './options';

export function useSearchResultsQuery(query: SearchResultsQuery) {
  const enabled = query.keyword.trim().length > 0;

  return useQuery({
    enabled,
    queryFn: () => getSearchResults(query),
    queryKey: queryKeys.searchResults(query),
    staleTime: QUERY_STALE_TIME.searchResults,
  });
}
```

- [ ] **Step 3: Update search page**

Modify `src/app/(main)/search/page.tsx`:

```ts
const resultsQuery = useSearchResultsQuery({
  keyword: submittedKeyword,
  page,
  size: PAGE_SIZE,
  sort,
  tab: activeTab,
});
```

Use cached data as the first render state:

```ts
const result = resultsQuery.data;
const isLoading = resultsQuery.isLoading && !result;
const isRefreshing = resultsQuery.isFetching && Boolean(result);
```

Keep search input text, recent history, swipe state, and active tab as existing local UI state.

- [ ] **Step 4: Verify search tests**

Run:

```bash
pnpm run test -- src/libs/query/use-search-results.test.ts src/libs/api/search.test.ts
```

Expected:

```text
PASS src/libs/query/use-search-results.test.ts
PASS src/libs/api/search.test.ts
```

---

## Task 5: Wrap Review Detail, Comments, And Vote Mutations

**Files:**
- Create: `src/libs/query/review-cache.ts`
- Create: `src/libs/query/use-review-detail.ts`
- Modify: `src/app/(main)/review/[id]/page.tsx`
- Modify: `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx`
- Test: `src/libs/query/review-cache.test.ts`

- [ ] **Step 1: Add review cache helper tests**

Create `src/libs/query/review-cache.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { applyReviewInteraction } from './review-cache';

describe('applyReviewInteraction', () => {
  it('updates liked state and count from backend reaction result', () => {
    expect(
      applyReviewInteraction(
        {
          dislikes: 1,
          interactionState: 'none',
          likes: 4,
        },
        {
          dislikeCount: 1,
          likeCount: 5,
          state: 'liked',
        },
      ),
    ).toEqual({
      dislikes: 1,
      interactionState: 'liked',
      likes: 5,
    });
  });
});
```

- [ ] **Step 2: Create review cache helper**

Create `src/libs/query/review-cache.ts`:

```ts
import type { ReviewInteractionState } from '@/content/mock/review-detail';

export type ReviewInteractionPatch = {
  dislikeCount: number;
  likeCount: number;
  state: ReviewInteractionState;
};

export type ReviewInteractionTarget = {
  dislikes: number;
  interactionState: ReviewInteractionState;
  likes: number;
};

export function applyReviewInteraction<T extends ReviewInteractionTarget>(
  target: T,
  patch: ReviewInteractionPatch,
): T {
  return {
    ...target,
    dislikes: patch.dislikeCount,
    interactionState: patch.state,
    likes: patch.likeCount,
  };
}
```

- [ ] **Step 3: Create detail query hooks**

Create `src/libs/query/use-review-detail.ts`:

```ts
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getReviewComments,
  getReviewDetail,
  voteReview,
  type ReviewVoteAction,
} from '@/libs/api/review-detail';
import { queryKeys } from './keys';
import { QUERY_STALE_TIME } from './options';

export function useReviewDetailQuery(reviewId: string, initialData?: Awaited<ReturnType<typeof getReviewDetail>>) {
  return useQuery({
    initialData,
    queryFn: () => getReviewDetail(reviewId),
    queryKey: queryKeys.reviewDetail(reviewId),
    staleTime: QUERY_STALE_TIME.reviewDetail,
  });
}

export function useReviewCommentsQuery(reviewId: string, page: number, size: number) {
  return useQuery({
    queryFn: () => getReviewComments(reviewId, { page, size }),
    queryKey: queryKeys.comments(reviewId, page, size),
    staleTime: QUERY_STALE_TIME.comments,
  });
}

export function useReviewVoteMutation(reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (action: ReviewVoteAction) => voteReview(reviewId, action),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviewDetail(reviewId) });
      void queryClient.invalidateQueries({ queryKey: ['home-snapshot'] });
      void queryClient.invalidateQueries({ queryKey: ['search-results'] });
      void queryClient.invalidateQueries({ queryKey: ['profile-likes'] });
    },
  });
}
```

- [ ] **Step 4: Hydrate initial detail data from server page**

Modify `src/app/(main)/review/[id]/page.tsx`:

```tsx
<ReviewDetailClient
  initialData={initialData}
  initialSheet={initialSheet}
  initialStatus={status}
  reviewId={id}
/>
```

Keep the server first-paint fetch because it avoids blank detail pages on first entry.

- [ ] **Step 5: Replace direct client reloads**

Modify `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx`:

```ts
const detailQuery = useReviewDetailQuery(reviewId, initialDetailResult);
const voteMutation = useReviewVoteMutation(reviewId);
```

Use query invalidation after:

- review vote
- comment publish
- reply publish
- comment like
- delete review

Keep local optimistic temporary comment state only until backend response returns.

- [ ] **Step 6: Verify review detail tests**

Run:

```bash
pnpm run test -- src/libs/query/review-cache.test.ts src/libs/api/review-detail.test.ts src/app/(main)/review/[id]/review-detail-auth.test.ts
```

Expected:

```text
PASS src/libs/query/review-cache.test.ts
PASS src/libs/api/review-detail.test.ts
PASS src/app/(main)/review/[id]/review-detail-auth.test.ts
```

---

## Task 6: Wrap Store Detail And Store Reviews

**Files:**
- Create: `src/libs/query/use-store-detail.ts`
- Modify: `src/app/(main)/store/[id]/page.tsx`
- Modify: `src/app/(main)/store/[id]/_components/StoreDetailClient.tsx`
- Test: `src/libs/query/use-store-detail.test.ts`

- [ ] **Step 1: Add store key test**

Create `src/libs/query/use-store-detail.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('store detail query contract', () => {
  it('separates store detail and paginated reviews', () => {
    expect(queryKeys.storeDetail('1')).toEqual(['store-detail', '1']);
    expect(queryKeys.storeReviews('1', { page: 2, size: 10 })).toEqual([
      'store-reviews',
      '1',
      { page: 2, size: 10 },
    ]);
  });
});
```

- [ ] **Step 2: Create store query hook**

Create `src/libs/query/use-store-detail.ts`:

```ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getStoreDetail, getStoreReviews } from '@/libs/api/store-detail';
import { queryKeys } from './keys';
import { QUERY_STALE_TIME } from './options';

export function useStoreDetailQuery(storeId: string, initialData?: Awaited<ReturnType<typeof getStoreDetail>>) {
  return useQuery({
    initialData,
    queryFn: () => getStoreDetail(storeId),
    queryKey: queryKeys.storeDetail(storeId),
    staleTime: QUERY_STALE_TIME.storeDetail,
  });
}

export function useStoreReviewsQuery(storeId: string, page: number, size: number) {
  return useQuery({
    queryFn: () => getStoreReviews(storeId, { page, size }),
    queryKey: queryKeys.storeReviews(storeId, { page, size }),
    staleTime: QUERY_STALE_TIME.storeReviews,
  });
}
```

- [ ] **Step 3: Update store detail page**

Keep `src/app/(main)/store/[id]/page.tsx` server fetch for first paint. Pass the result into `StoreDetailClient` as initial data.

- [ ] **Step 4: Update store reviews pagination**

Modify `src/app/(main)/store/[id]/_components/StoreDetailClient.tsx`:

```ts
const reviewsQuery = useStoreReviewsQuery(storeId, page, PAGE_SIZE);
```

Use cached pages when navigating between tabs or returning to the store page. Keep selected tab and sheet state local.

- [ ] **Step 5: Verify store tests**

Run:

```bash
pnpm run test -- src/libs/query/use-store-detail.test.ts src/libs/api/store-detail.test.ts
```

Expected:

```text
PASS src/libs/query/use-store-detail.test.ts
PASS src/libs/api/store-detail.test.ts
```

---

## Task 7: Wrap Profile Likes

**Files:**
- Create: `src/libs/query/use-profile-likes.ts`
- Modify: `src/app/(main)/profile/_components/MyLikesList.tsx`
- Test: `src/libs/query/use-profile-likes.test.ts`

- [ ] **Step 1: Add profile likes key test**

Create `src/libs/query/use-profile-likes.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('profile likes query contract', () => {
  it('keys liked reviews by page and size', () => {
    expect(queryKeys.profileLikes(1, 20)).toEqual(['profile-likes', 1, 20]);
  });
});
```

- [ ] **Step 2: Create profile likes hook**

Create `src/libs/query/use-profile-likes.ts`:

```ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getMyLikes } from '@/libs/api/profile';
import { queryKeys } from './keys';
import { QUERY_STALE_TIME } from './options';

export function useProfileLikesQuery(page: number, size: number) {
  return useQuery({
    queryFn: () => getMyLikes(page, size),
    queryKey: queryKeys.profileLikes(page, size),
    staleTime: QUERY_STALE_TIME.profileList,
  });
}
```

- [ ] **Step 3: Update MyLikesList**

Modify `src/app/(main)/profile/_components/MyLikesList.tsx` to use `useProfileLikesQuery(page, size)` instead of direct `getMyLikes` callback fetching.

When a review is unliked from another page, invalidate:

```ts
void queryClient.invalidateQueries({ queryKey: ['profile-likes'] });
```

- [ ] **Step 4: Verify profile tests**

Run:

```bash
pnpm run test -- src/libs/query/use-profile-likes.test.ts src/libs/api/profile.test.ts
```

Expected:

```text
PASS src/libs/query/use-profile-likes.test.ts
PASS src/libs/api/profile.test.ts
```

---

## Task 8: Cross-Page Vote State Synchronization

**Files:**
- Modify: `src/libs/query/review-cache.ts`
- Modify: `src/libs/query/use-review-detail.ts`
- Modify: `src/app/(main)/_home/HomeReviewCard.tsx`
- Modify: `src/app/(main)/review/[id]/_components/ReviewDetailClient.tsx`
- Test: `src/libs/query/review-cache.test.ts`

- [ ] **Step 1: Extend cache helper test**

Add this test to `src/libs/query/review-cache.test.ts`:

```ts
it('can determine whether a liked review should be removed from profile likes', () => {
  expect(shouldRemoveFromLikedList('none')).toBe(true);
  expect(shouldRemoveFromLikedList('disliked')).toBe(true);
  expect(shouldRemoveFromLikedList('liked')).toBe(false);
});
```

- [ ] **Step 2: Extend helper**

Modify `src/libs/query/review-cache.ts`:

```ts
export function shouldRemoveFromLikedList(state: ReviewInteractionState): boolean {
  return state !== 'liked';
}
```

- [ ] **Step 3: Update mutation behavior**

In `useReviewVoteMutation`, after a successful backend response:

- Invalidate `review-detail:{id}`.
- Invalidate all `home-snapshot` keys.
- Invalidate all `search-results` keys.
- Invalidate all `profile-likes` keys.

Use broad prefix invalidation for list pages because the same review can appear under different filters and search terms.

- [ ] **Step 4: Keep UI optimistic state local only during pending mutation**

In `HomeReviewCard` and `ReviewDetailClient`, keep the button disabled or pending during mutation. After success, let Query cache refresh become the source of truth.

- [ ] **Step 5: Verify vote-related tests**

Run:

```bash
pnpm run test -- src/libs/query/review-cache.test.ts src/app/(main)/_home/HomeReviewCard.test.ts src/libs/api/profile.test.ts src/libs/api/review-detail.test.ts
```

Expected:

```text
PASS src/libs/query/review-cache.test.ts
PASS src/app/(main)/_home/HomeReviewCard.test.ts
PASS src/libs/api/profile.test.ts
PASS src/libs/api/review-detail.test.ts
```

---

## Task 9: Final Verification

**Files:**
- No new files.

- [ ] **Step 1: Run targeted tests**

Run:

```bash
pnpm run test -- src/libs/query/keys.test.ts src/libs/query/use-home-snapshot.test.ts src/libs/query/use-search-results.test.ts src/libs/query/use-store-detail.test.ts src/libs/query/use-profile-likes.test.ts src/libs/query/review-cache.test.ts
```

Expected:

```text
PASS all targeted query tests
```

- [ ] **Step 2: Run full tests**

Run:

```bash
pnpm run test
```

Expected:

```text
PASS all Vitest suites
```

- [ ] **Step 3: Run type check**

Run:

```bash
pnpm run check:types
```

Expected:

```text
tsc exits with code 0
```

- [ ] **Step 4: Run lint if type check passes**

Run:

```bash
pnpm run lint
```

Expected:

```text
ultracite check exits with code 0
```

- [ ] **Step 5: Manual browser check**

Use the in-app browser at `http://localhost:3000`.

Check:

- Open home, wait for reviews, enter a review detail, then go back. Home should show cached list immediately.
- Search a keyword, open a result, then go back. Search results should not blank-load again.
- Open a review detail, like it, go back to home. Like state should not obviously contradict detail state after refresh.
- Open profile liked reviews after liking a review. The item should show liked state.
- Open store detail, load more reviews, leave and return. Previously loaded pages should not restart from blank.

---

## Implementation Order

1. Add Query dependency and provider.
2. Add query keys and cache policy.
3. Migrate home feed.
4. Migrate review detail and vote mutation.
5. Migrate search.
6. Migrate store detail.
7. Migrate profile likes.
8. Final cross-page vote sync pass.

This order improves the most visible navigation path first: home -> detail -> back.

## Open Questions

- The dependency install requires network access. If network is blocked, use a small in-house cache only as a temporary fallback, but do not implement a full custom query library.
- If backend list endpoints do not consistently return `user_reaction`, the frontend can only preserve click state optimistically until the next authenticated response refreshes.
- If SSR detail responses are unauthenticated but client responses are authenticated, the detail page should keep server data for first paint and then refresh once auth is confirmed.

## Done Criteria

- Returning to home/search/store/profile pages shows cached data immediately.
- Detail and list vote states converge after mutation refresh.
- No page stores backend list data in a global UI store.
- `pnpm run test` passes.
- `pnpm run check:types` passes, unless the Windows sandbox blocks process creation; if blocked, report the exact error.
- `pnpm run lint` passes after type checks, or any unrelated baseline failure is explicitly documented.
