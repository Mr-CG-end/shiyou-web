# 个人中心 · 账号信息与设置页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `/profile/settings` 从占位页做成真实「账号与安全」页——展示脱敏手机号 / 邮箱 / 是否已设密码，提供进入改密码 / 换手机 / 换邮箱的入口与退出登录。

**Architecture:** 新增 `src/libs/api/account.ts` 调 `GET /users/account_info` 与 `POST /auth/logout`（`client.ts` 范式）；脱敏纯函数放 `src/libs/account/mask.ts`（可单测）；`/profile/settings` 页用新的 `AccountSecurityList` 客户端组件替换 `ProfileSettingsPlaceholder`。改密码 / 换手机 / 换邮箱的子页本身属 Plan 3，本计划只建好入口（指向 `/profile/settings/{password,phone,email}`，子页未建前点击进入 404，故本计划与 Plan 3 配套交付或先合并 Plan 3）。

**Tech Stack:** Next.js App Router、TypeScript、Tailwind v4、antd-mobile（Dialog/Toast）、vitest、lucide-react。

**前置依据：** `docs/plans/personal-center-phase-plan.md`（Phase 3 / Phase 5 中 account_info 与退出登录部分）。

## 接口契约（已确认）

- `GET /api/v1/users/account_info`（bearerAuth）→ `data: { phone:string, email:string, has_password:boolean }`，`email:""` = 未绑定。样例 `{ "phone":"13800000001", "email":"", "has_password":true }`。
- `POST /api/v1/auth/logout`（bearerAuth）→ `data` 无实义；前端随后清本地 session。

## File Structure

| 文件 | 动作 | 职责 |
| --- | --- | --- |
| `src/types/account.ts` | 新建 | `AccountInfo = { phone, email, hasPassword }` |
| `src/libs/account/mask.ts` | 新建 | `maskPhone` / `maskEmail` 脱敏纯函数 |
| `src/libs/account/mask.test.ts` | 新建 | 脱敏单测 |
| `src/libs/api/account.ts` | 新建 | `getAccountInfo` / `logout` adapter |
| `src/libs/api/account.test.ts` | 新建 | adapter 单测 |
| `src/content/copy.ts` | 改 | 重写 `profilePage.settingsPage` 文案 |
| `src/app/(main)/profile/_components/AccountSecurityList.tsx` | 新建 | 账号信息展示 + 入口 + 退出登录 |
| `src/app/(main)/profile/settings/page.tsx` | 改 | 渲染 `AccountSecurityList` 取代占位 |
| `src/app/(main)/profile/_components/ProfileSettingsPlaceholder.tsx` | 删 | 占位组件被取代 |

---

## Task 1: 账号信息类型与脱敏函数

**Files:**
- Create: `src/types/account.ts`
- Create: `src/libs/account/mask.ts`
- Test: `src/libs/account/mask.test.ts`

- [ ] **Step 1: 写类型** — `src/types/account.ts`：

```ts
/** `GET /users/account_info` 映射后的账号安全信息。 */
export type AccountInfo = {
  /** 绑定手机号，明文（展示时脱敏） */
  phone: string;
  /** 绑定邮箱，"" 表示未绑定 */
  email: string;
  /** 是否已设置登录密码（false → 文案显示「设置密码」） */
  hasPassword: boolean;
};
```

- [ ] **Step 2: 写失败测试** — `src/libs/account/mask.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { maskEmail, maskPhone } from './mask';

describe('maskPhone', () => {
  it('keeps first 3 and last 4 digits', () => {
    expect(maskPhone('13800000001')).toBe('138****0001');
  });

  it('returns short inputs unchanged', () => {
    expect(maskPhone('123')).toBe('123');
  });
});

describe('maskEmail', () => {
  it('keeps the first local char and the domain', () => {
    expect(maskEmail('abcde@qq.com')).toBe('a***@qq.com');
  });

  it('returns inputs without @ unchanged', () => {
    expect(maskEmail('not-an-email')).toBe('not-an-email');
  });

  it('returns empty string unchanged', () => {
    expect(maskEmail('')).toBe('');
  });
});
```

- [ ] **Step 3: 跑测试确认失败**

Run: `pnpm exec vitest run src/libs/account/mask.test.ts`
Expected: FAIL — `./mask` 不存在。

- [ ] **Step 4: 实现** — `src/libs/account/mask.ts`：

```ts
/** 手机号脱敏：保留前 3 位与后 4 位，如 138****0001。 */
export function maskPhone(phone: string): string {
  if (phone.length < 7) {
    return phone;
  }
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

/** 邮箱脱敏：保留本地部分首字符与完整域名，如 a***@qq.com。 */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) {
    return email;
  }
  return `${email.slice(0, 1)}***${email.slice(at)}`;
}
```

- [ ] **Step 5: 跑测试确认通过**

Run: `pnpm exec vitest run src/libs/account/mask.test.ts`
Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add src/types/account.ts src/libs/account/mask.ts src/libs/account/mask.test.ts
git commit -m "feat(个人中心): 账号信息类型与手机/邮箱脱敏函数"
```

---

## Task 2: account adapter（getAccountInfo / logout）

**Files:**
- Create: `src/libs/api/account.ts`
- Test: `src/libs/api/account.test.ts`

- [ ] **Step 1: 写失败测试** — `src/libs/api/account.test.ts`：

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccountInfo, logout } from './account';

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

const clearSessionMock = vi.fn();
vi.mock('@/libs/auth/session', () => ({
  clearSession: () => clearSessionMock(),
  getSession: () => null,
  restoreSession: () => Promise.resolve(null),
}));

beforeEach(() => {
  fetchMock.mockReset();
  clearSessionMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('account adapter', () => {
  it('gets and maps account info', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({
        code: 200,
        message: '成功',
        data: { phone: '13800000001', email: '', has_password: true },
      }),
    );

    const result = await getAccountInfo();

    expect(requestUrlAt().pathname).toBe('/api/v1/users/account_info');
    expect(result).toEqual({
      ok: true,
      data: { phone: '13800000001', email: '', hasPassword: true },
    });
  });

  it('maps malformed account info to network_error', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { phone: 1 } }),
    );

    const result = await getAccountInfo();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });

  it('logs out and clears the local session even when backend succeeds', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await logout();

    expect(requestUrlAt().pathname).toBe('/api/v1/auth/logout');
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ ok: true, data: true });
  });

  it('clears the local session even when logout request fails', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await logout();

    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(false);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run src/libs/api/account.test.ts`
Expected: FAIL — `./account` 不存在。

- [ ] **Step 3: 实现** — `src/libs/api/account.ts`：

```ts
import { clearSession } from '@/libs/auth/session';
import type { AccountInfo } from '@/types/account';
import type { AuthApiResult, AuthError } from '@/types/auth';
import { getBackendJson, postBackendJson } from './client';

const ACCOUNT_INFO_ENDPOINT = '/api/v1/users/account_info';
const LOGOUT_ENDPOINT = '/api/v1/auth/logout';

type BackendAccountInfo = {
  phone: string;
  email: string;
  has_password: boolean;
};

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isBackendAccountInfo(value: unknown): value is BackendAccountInfo {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as BackendAccountInfo).phone === 'string' &&
    typeof (value as BackendAccountInfo).email === 'string' &&
    typeof (value as BackendAccountInfo).has_password === 'boolean'
  );
}

export async function getAccountInfo(): Promise<AuthApiResult<AccountInfo>> {
  const result = await getBackendJson<unknown>(ACCOUNT_INFO_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isBackendAccountInfo(result.data.data)) {
    return makeUnknownError();
  }
  const data = result.data.data;
  return { ok: true, data: { phone: data.phone, email: data.email, hasPassword: data.has_password } };
}

export async function logout(): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(LOGOUT_ENDPOINT, {});
  // 无论后端成功与否都清本地态，避免残留登录状态。
  clearSession();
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

Run: `pnpm exec vitest run src/libs/api/account.test.ts`
Expected: PASS（4 用例）。

- [ ] **Step 5: 提交**

```bash
git add src/libs/api/account.ts src/libs/api/account.test.ts
git commit -m "feat(个人中心): account adapter（账号信息/退出登录）"
```

---

## Task 3: 重写设置页文案

**Files:**
- Modify: `src/content/copy.ts`（`profilePage.settingsPage`，约 449–466 行）

- [ ] **Step 1: 替换 settingsPage** — 把整个 `settingsPage` 对象替换为：

```ts
    settingsPage: {
      accountSectionTitle: '账号与安全',
      loadError: '账号信息加载失败，点一下重试',
      retry: '重试',
      passwordSetLabel: '设置密码',
      passwordChangeLabel: '修改密码',
      passwordHint: '用于密码登录',
      phoneLabel: '手机号',
      phoneHint: '登录与找回账号使用',
      emailLabel: '邮箱',
      emailBoundHint: '用于找回账号',
      emailUnbound: '未绑定',
      logout: {
        action: '退出登录',
        confirmTitle: '退出登录？',
        confirmContent: '退出后需重新登录才能查看个人内容。',
        confirmOk: '退出登录',
        confirmCancel: '再想想',
        failedToast: '退出失败，请稍后重试',
      },
    },
```

- [ ] **Step 2: 校验类型（预期占位组件报错）**

Run: `pnpm run check:types`
Expected: FAIL — `ProfileSettingsPlaceholder.tsx` 引用了已删除的 `settingsPage.entries/comingSoonNotice`。该组件将在 Task 5 删除。

- [ ] **Step 3: 暂不提交**

与 Task 4–5 一并通过 `check:types` 后提交。

---

## Task 4: AccountSecurityList 组件

**Files:**
- Create: `src/app/(main)/profile/_components/AccountSecurityList.tsx`

- [ ] **Step 1: 新建组件** — 写入：

```tsx
'use client';

import { Dialog, Toast } from 'antd-mobile';
import { ChevronRight, KeyRound, LogOut, Mail, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getAccountInfo, logout } from '@/libs/api/account';
import { maskEmail, maskPhone } from '@/libs/account/mask';
import type { AccountInfo } from '@/types/account';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; info: AccountInfo };

function SkeletonRows() {
  return (
    <div aria-hidden="true" className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
      <div className="flex flex-col gap-4">
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
        <div className="h-6 animate-pulse rounded-sy-full bg-sy-border" />
      </div>
    </div>
  );
}

export function AccountSecurityList() {
  const copy = appCopy.profilePage.settingsPage;
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loggingOut, setLoggingOut] = useState(false);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await getAccountInfo();
    if (!mountedRef.current) {
      return;
    }
    setState(result.ok ? { status: 'ready', info: result.data } : { status: 'error' });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const handleLogout = useCallback(async () => {
    if (loggingOut) {
      return;
    }
    try {
      const confirmed = await Dialog.confirm({
        title: copy.logout.confirmTitle,
        content: copy.logout.confirmContent,
        confirmText: copy.logout.confirmOk,
        cancelText: copy.logout.confirmCancel,
      });
      if (!confirmed) {
        return;
      }
      setLoggingOut(true);
      await logout();
      // logout() 已清本地 session；无论后端结果如何都跳回首页。
      router.replace('/');
    } catch {
      if (mountedRef.current) {
        setLoggingOut(false);
        Toast.show({ icon: 'fail', content: copy.logout.failedToast });
      }
    }
  }, [copy.logout, loggingOut, router]);

  if (state.status === 'loading') {
    return (
      <section className="flex flex-1 flex-col gap-6 px-4 py-4">
        <SkeletonRows />
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-sm text-sy-text-secondary">{copy.loadError}</p>
        <button
          className="inline-flex h-9 items-center rounded-sy-full bg-sy-primary px-5 text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover"
          onClick={() => {
            void load();
          }}
          type="button"
        >
          {copy.retry}
        </button>
      </section>
    );
  }

  const { info } = state;
  const rows = [
    {
      key: 'password',
      icon: KeyRound,
      label: info.hasPassword ? copy.passwordChangeLabel : copy.passwordSetLabel,
      value: copy.passwordHint,
      href: '/profile/settings/password',
    },
    {
      key: 'phone',
      icon: Smartphone,
      label: copy.phoneLabel,
      value: maskPhone(info.phone),
      href: '/profile/settings/phone',
    },
    {
      key: 'email',
      icon: Mail,
      label: copy.emailLabel,
      value: info.email ? maskEmail(info.email) : copy.emailUnbound,
      href: '/profile/settings/email',
    },
  ];

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-4">
      <div className="rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <h2 className="px-4 pt-4 pb-2 text-sm font-semibold text-sy-text">
          {copy.accountSectionTitle}
        </h2>
        <ul className="divide-y divide-sy-bg/80">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.key}>
                <Link className="flex items-center gap-3 px-4 py-4 active:opacity-70" href={row.href}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sy-bg text-sy-primary">
                    <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-sy-text">
                    {row.label}
                  </span>
                  <span className="shrink-0 text-xs text-sy-text-secondary">{row.value}</span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-sy-text/30" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <button
        className="flex items-center justify-center gap-2 rounded-sy-lg bg-sy-bg-card py-3.5 text-sm font-medium text-sy-error shadow-sy-sm transition-colors active:bg-rose-50 disabled:opacity-60"
        disabled={loggingOut}
        onClick={() => {
          void handleLogout();
        }}
        type="button"
      >
        <LogOut aria-hidden="true" className="size-4" strokeWidth={2} />
        {copy.logout.action}
      </button>
    </section>
  );
}
```

- [ ] **Step 2: 校验类型**

Run: `pnpm run check:types`
Expected: 仍因 `ProfileSettingsPlaceholder` 报错（Task 5 删除）；本文件无新错误。

- [ ] **Step 3: 暂不提交**（与 Task 5 合并）

---

## Task 5: 接入设置页并删除占位

**Files:**
- Modify: `src/app/(main)/profile/settings/page.tsx`
- Delete: `src/app/(main)/profile/_components/ProfileSettingsPlaceholder.tsx`

- [ ] **Step 1: 改 settings 页** — 整文件替换 `src/app/(main)/profile/settings/page.tsx`：

```tsx
import { appCopy } from '@/content/copy';
import { AccountSecurityList } from '../_components/AccountSecurityList';
import { ProfileSubpageHeader } from '../_components/ProfileSubpageHeader';

export default function ProfileSettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.settings} />
      <AccountSecurityList />
    </div>
  );
}
```

- [ ] **Step 2: 删除占位组件**

```bash
git rm "src/app/(main)/profile/_components/ProfileSettingsPlaceholder.tsx"
```

- [ ] **Step 3: 确认无残留引用**

Run: `pnpm exec rg "ProfileSettingsPlaceholder|settingsPage.entries|comingSoonNotice" src`
Expected: 无命中。

- [ ] **Step 4: 类型检查**

Run: `pnpm run check:types`
Expected: PASS（全绿）。

- [ ] **Step 5: 全量测试 + 定向质量门**

Run: `pnpm run test`
Expected: PASS。

Run: `pnpm exec ultracite check --type-aware --type-check "src/libs/api/account.ts" "src/libs/account/mask.ts" "src/app/(main)/profile/_components/AccountSecurityList.tsx" "src/app/(main)/profile/settings/page.tsx"`
Expected: PASS。

- [ ] **Step 6: 文案硬编码扫描**

Run: `pnpm exec rg "[一-鿿]" "src/app/(main)/profile/_components/AccountSecurityList.tsx"`
Expected: 仅命中注释。

- [ ] **Step 7: 提交**

```bash
git add -A
git commit -m "feat(个人中心): 设置页接入账号信息展示与退出登录"
```

---

## Self-Review（已核对）

- **Spec 覆盖**：account_info 展示（Task 2/4）、脱敏（Task 1）、设置页改造（Task 4/5）、退出登录（Task 2/4）、设置/修改密码文案按 `hasPassword` 切换（Task 4）。改密码 / 换手机 / 换邮箱子页属 Plan 3。
- **占位扫描**：无 TODO / TBD；改代码步骤均含完整代码。
- **类型一致性**：`AccountInfo { phone, email, hasPassword }` 在类型 / adapter / 组件 / 测试间一致；`getAccountInfo`/`logout` 签名与组件、测试一致。
- **交付依赖**：本计划入口指向 `/profile/settings/{password,phone,email}`，这些子页由 Plan 3 建立。建议 Plan 2 与 Plan 3 连续交付；若先单独交付 Plan 2，三个入口点击会进入未建路由（404），可临时禁用入口或与 Plan 3 合并。
- **验证缺口**：退出登录跳转、入口导航属交互，靠 `check:types` + 真机验收；脱敏与 adapter 有单测。
