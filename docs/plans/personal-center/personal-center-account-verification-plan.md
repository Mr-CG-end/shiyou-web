# 个人中心 · 改密码 / 换手机 / 换邮箱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现个人中心三个验证类账号操作页——修改密码（手机 / 邮箱验证）、修改绑定手机号、绑定 / 修改邮箱。

**Architecture:** 验证码相关接口扩展进 `src/libs/api/account.ts`（沿用 Plan 2 的 adapter）。短信发码统一通过复用 auth 模块的 `CaptchaDialog`（滑块人机验证）gate——该弹窗在后端返回「无需人机验证」（`captcha_not_needed`/2002）时会自动放行，故对「这些场景是否需要人机验证」两种后端行为都成立；邮箱发码无人机验证、走频控倒计时。改密码因 `change_password` 接口不带 code，采用「先 `*_captcha/verify` 校验 → 再 `change_password`」两段式；换手机 / 换邮箱的动作接口自带 code，发码后直接提交。

**Tech Stack:** Next.js App Router、TypeScript、Tailwind v4、antd-mobile（Toast）、vitest、lucide-react；复用 `CaptchaDialog`、`@/validations/auth`、`useCountdown`。

**前置依据：** `docs/plans/personal-center-phase-plan.md`（Phase 3–4 与「验证流程设计」）；与 `personal-center-account-settings-plan.md`（Plan 2）配套——Plan 2 建立 `/profile/settings` 入口与 `account.ts` 基础，本计划建立三个子页与验证类 adapter。**建议在 Plan 2 之后执行。**

## 接口契约（已确认）

- `POST /sms_captcha` ← `{ phone, scene, device_id }`，改密码 scene=`reset_pwd`、换手机 scene=`change_phone`；成功 `data` 可能含 `cooldown_seconds`。
- `POST /sms_captcha/verify` ← `{ phone, code, scene }`；失败如 `2005「短信验证码错误或已过期」`。
- `POST /email_captcha/send` ← `{ email, scene }` → `data: { retry_after }`，改密码 scene=`reset_pwd`、绑邮箱 scene=`bind_email`。
- `POST /email_captcha/verify` ← `{ email, code, scene }`。
- `POST /users/change_password` ← `{ new_password, confirm_password, phone? | email? }`（无 code，靠前置 verify）。
- `POST /users/change_phone` ← `{ old_phone, new_phone, new_code }`（自带 code）。
- `POST /users/bind_email` ← `{ email, code, old_email? }`（自带 code；首次绑定 old_email 可空）。

> **验证点（执行时联调确认）**：`graph_captcha` 是否支持 `scene=reset_pwd/change_phone`。若不支持且返回非 `captcha_not_needed` 的错误，则发码改为「直接调发码接口、收到 `2007 需要人机验证` 时再开 `CaptchaDialog` 重试」。本计划默认 CaptchaDialog 前置 gate（含 not-needed 自动放行）。

## File Structure

| 文件 | 动作 | 职责 |
| --- | --- | --- |
| `src/types/auth.ts` | 改 | `CaptchaScene` 增 `reset_pwd \| change_phone` |
| `src/validations/account.ts` | 新建 | `isValidEmail` |
| `src/validations/account.test.ts` | 新建 | email 校验单测 |
| `src/libs/api/account.ts` | 改 | 增 send/verify（sms+email）、changePassword、changePhone、bindEmail |
| `src/libs/api/account.test.ts` | 改 | 补上述函数单测 |
| `src/content/copy.ts` | 改 | 增 `profilePage.securityForms` |
| `src/app/(main)/profile/_components/useCountdown.ts` | 新建 | 倒计时 hook |
| `src/app/(main)/profile/_components/ChangePasswordClient.tsx` | 新建 | 改密码（手机/邮箱验证） |
| `src/app/(main)/profile/_components/ChangePhoneClient.tsx` | 新建 | 换手机 |
| `src/app/(main)/profile/_components/BindEmailClient.tsx` | 新建 | 绑定/修改邮箱 |
| `src/app/(main)/profile/settings/password/page.tsx` | 新建 | 路由 |
| `src/app/(main)/profile/settings/phone/page.tsx` | 新建 | 路由 |
| `src/app/(main)/profile/settings/email/page.tsx` | 新建 | 路由 |

> 复用（不改）：`src/app/(auth)/login/_components/CaptchaDialog.tsx`（按路径导入；理想情况下未来可提升到 `src/components/`，本计划暂直接复用，不改 auth）。

---

## Task 1: 扩展 CaptchaScene 与邮箱校验

**Files:**
- Modify: `src/types/auth.ts:73`
- Create: `src/validations/account.ts`
- Test: `src/validations/account.test.ts`

- [ ] **Step 1: 扩 CaptchaScene** — `src/types/auth.ts` 第 73 行：

```ts
export type CaptchaScene = 'login_sms' | 'login_password' | 'reset_pwd' | 'change_phone';
```

- [ ] **Step 2: 写邮箱校验失败测试** — `src/validations/account.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { isValidEmail } from './account';

describe('isValidEmail', () => {
  it('accepts a normal email', () => {
    expect(isValidEmail('abc@qq.com')).toBe(true);
  });

  it('rejects strings without @ or domain', () => {
    expect(isValidEmail('abc')).toBe(false);
    expect(isValidEmail('abc@')).toBe(false);
    expect(isValidEmail('abc@qq')).toBe(false);
  });
});
```

- [ ] **Step 3: 跑测试确认失败**

Run: `pnpm exec vitest run src/validations/account.test.ts`
Expected: FAIL — `./account` 不存在。

- [ ] **Step 4: 实现** — `src/validations/account.ts`：

```ts
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Check whether a candidate is a plausibly valid email address.
 * @param value Raw email input.
 * @returns True when the value matches a basic email pattern.
 */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}
```

- [ ] **Step 5: 跑测试确认通过**

Run: `pnpm exec vitest run src/validations/account.test.ts`
Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add src/types/auth.ts src/validations/account.ts src/validations/account.test.ts
git commit -m "feat(个人中心): 扩展验证码场景与邮箱校验"
```

---

## Task 2: 扩展 account adapter（发码 / 校验 / 三动作）

**Files:**
- Modify: `src/libs/api/account.ts`（在 Plan 2 文件基础上追加）
- Test: `src/libs/api/account.test.ts`（追加用例）

- [ ] **Step 1: 追加失败测试** — 在 `account.test.ts` 顶部 import 增加新函数，并在 `describe('account adapter', ...)` 内追加：

import 改为：

```ts
import {
  bindEmail,
  changePassword,
  changePhone,
  getAccountInfo,
  logout,
  sendEmailCode,
  sendSmsCode,
  verifyEmailCode,
  verifySmsCode,
} from './account';
```

追加用例：

```ts
  it('sends sms code with scene and device id', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { cooldown_seconds: 60 } }),
    );

    const result = await sendSmsCode('13800000001', 'reset_pwd');

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(requestUrlAt().pathname).toBe('/api/v1/sms_captcha');
    expect(body).toMatchObject({ phone: '13800000001', scene: 'reset_pwd' });
    expect(typeof body.device_id).toBe('string');
    expect(result).toEqual({ ok: true, data: { cooldownSeconds: 60 } });
  });

  it('verifies sms code and surfaces backend error message', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 2005, message: '短信验证码错误或已过期', data: null }),
    );

    const result = await verifySmsCode('13800000001', '000000', 'reset_pwd');

    expect(requestUrlAt().pathname).toBe('/api/v1/sms_captcha/verify');
    expect(result).toEqual({
      ok: false,
      error: { code: 'unknown', message: '短信验证码错误或已过期' },
    });
  });

  it('sends email code reading retry_after as cooldown', async () => {
    fetchMock.mockResolvedValueOnce(
      backendResponse({ code: 200, message: '成功', data: { retry_after: 60 } }),
    );

    const result = await sendEmailCode('abc@qq.com', 'bind_email');

    expect(requestUrlAt().pathname).toBe('/api/v1/email_captcha/send');
    expect(result).toEqual({ ok: true, data: { cooldownSeconds: 60 } });
  });

  it('verifies email code', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await verifyEmailCode('abc@qq.com', '123456', 'reset_pwd');

    expect(requestUrlAt().pathname).toBe('/api/v1/email_captcha/verify');
    expect(result).toEqual({ ok: true, data: true });
  });

  it('changes password sending the chosen channel only', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await changePassword({
      newPassword: 'abc123',
      confirmPassword: 'abc123',
      phone: '13800000001',
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(requestUrlAt().pathname).toBe('/api/v1/users/change_password');
    expect(body).toEqual({
      new_password: 'abc123',
      confirm_password: 'abc123',
      phone: '13800000001',
    });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('changes phone with old/new/code', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    const result = await changePhone({
      oldPhone: '13800000001',
      newPhone: '13712345678',
      newCode: '123456',
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(requestUrlAt().pathname).toBe('/api/v1/users/change_phone');
    expect(body).toEqual({
      old_phone: '13800000001',
      new_phone: '13712345678',
      new_code: '123456',
    });
    expect(result).toEqual({ ok: true, data: true });
  });

  it('binds email omitting old_email when first binding', async () => {
    fetchMock.mockResolvedValueOnce(backendResponse({ code: 200, message: '成功', data: null }));

    await bindEmail({ email: 'new@qq.com', code: '123456' });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(requestUrlAt().pathname).toBe('/api/v1/users/bind_email');
    expect(body).toEqual({ email: 'new@qq.com', code: '123456' });
    expect('old_email' in body).toBe(false);
  });
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run src/libs/api/account.test.ts`
Expected: FAIL — 新函数未导出。

- [ ] **Step 3: 追加实现** — 在 `src/libs/api/account.ts`：

顶部 import 增加 `getAuthDeviceId` 与 `BackendApiEnvelope` 类型，并把 `postBackendJson` 保持导入：

```ts
import { getAuthDeviceId } from '@/libs/auth/device';
import type { BackendApiEnvelope } from './client';
```

文件末尾追加：

```ts
export type SmsScene = 'reset_pwd' | 'change_phone';
export type EmailScene = 'reset_pwd' | 'bind_email';

const SMS_SEND_ENDPOINT = '/api/v1/sms_captcha';
const SMS_VERIFY_ENDPOINT = '/api/v1/sms_captcha/verify';
const EMAIL_SEND_ENDPOINT = '/api/v1/email_captcha/send';
const EMAIL_VERIFY_ENDPOINT = '/api/v1/email_captcha/verify';
const CHANGE_PASSWORD_ENDPOINT = '/api/v1/users/change_password';
const CHANGE_PHONE_ENDPOINT = '/api/v1/users/change_phone';
const BIND_EMAIL_ENDPOINT = '/api/v1/users/bind_email';
const DEFAULT_COOLDOWN_SECONDS = 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mapEnvelope<T>(
  result: AuthApiResult<BackendApiEnvelope<unknown>>,
  onData: (data: unknown) => AuthApiResult<T>,
): AuthApiResult<T> {
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return onData(result.data.data);
}

function mapCooldown(data: unknown, key: 'cooldown_seconds' | 'retry_after'): { cooldownSeconds: number } {
  const value = isRecord(data) ? data[key] : undefined;
  return { cooldownSeconds: typeof value === 'number' ? value : DEFAULT_COOLDOWN_SECONDS };
}

export async function sendSmsCode(
  phone: string,
  scene: SmsScene,
): Promise<AuthApiResult<{ cooldownSeconds: number }>> {
  const result = await postBackendJson<unknown>(SMS_SEND_ENDPOINT, {
    phone,
    scene,
    device_id: getAuthDeviceId(),
  });
  return mapEnvelope(result, (data) => ({ ok: true, data: mapCooldown(data, 'cooldown_seconds') }));
}

export async function verifySmsCode(
  phone: string,
  code: string,
  scene: SmsScene,
): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(SMS_VERIFY_ENDPOINT, { phone, code, scene });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function sendEmailCode(
  email: string,
  scene: EmailScene,
): Promise<AuthApiResult<{ cooldownSeconds: number }>> {
  const result = await postBackendJson<unknown>(EMAIL_SEND_ENDPOINT, { email, scene });
  return mapEnvelope(result, (data) => ({ ok: true, data: mapCooldown(data, 'retry_after') }));
}

export async function verifyEmailCode(
  email: string,
  code: string,
  scene: EmailScene,
): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(EMAIL_VERIFY_ENDPOINT, { email, code, scene });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function changePassword(input: {
  newPassword: string;
  confirmPassword: string;
  phone?: string;
  email?: string;
}): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = {
    new_password: input.newPassword,
    confirm_password: input.confirmPassword,
  };
  if (input.phone) {
    body.phone = input.phone;
  }
  if (input.email) {
    body.email = input.email;
  }
  const result = await postBackendJson<unknown>(CHANGE_PASSWORD_ENDPOINT, body);
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function changePhone(input: {
  oldPhone: string;
  newPhone: string;
  newCode: string;
}): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>(CHANGE_PHONE_ENDPOINT, {
    old_phone: input.oldPhone,
    new_phone: input.newPhone,
    new_code: input.newCode,
  });
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}

export async function bindEmail(input: {
  email: string;
  code: string;
  oldEmail?: string;
}): Promise<AuthApiResult<true>> {
  const body: Record<string, unknown> = { email: input.email, code: input.code };
  if (input.oldEmail) {
    body.old_email = input.oldEmail;
  }
  const result = await postBackendJson<unknown>(BIND_EMAIL_ENDPOINT, body);
  return mapEnvelope(result, () => ({ ok: true, data: true }));
}
```

> 注：Plan 2 的 `account.ts` 已 import `postBackendJson`、定义 `makeBackendError`；若 Plan 2 未保留 `isRecord`，本 Task 新增的 `isRecord` 即为首次定义（勿重复声明）。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm exec vitest run src/libs/api/account.test.ts`
Expected: PASS（Plan 2 的 4 用例 + 本 Task 7 用例）。

- [ ] **Step 5: 提交**

```bash
git add src/libs/api/account.ts src/libs/api/account.test.ts
git commit -m "feat(个人中心): account adapter 增发码/校验与改密改绑接口"
```

---

## Task 3: 安全表单文案 + 倒计时 hook

**Files:**
- Modify: `src/content/copy.ts`（`profilePage` 内追加 `securityForms`）
- Create: `src/app/(main)/profile/_components/useCountdown.ts`

- [ ] **Step 1: 追加 securityForms 文案** — 在 `profilePage` 内（`settingsPage` 之后）追加：

```ts
    securityForms: {
      channelPhone: '手机验证',
      channelEmail: '邮箱验证',
      sendCode: '获取验证码',
      sending: '发送中...',
      resend: '重新获取',
      countdownTemplate: (s: number) => `${s}s 后重发`,
      codePlaceholder: '请输入 6 位验证码',
      codeInvalid: '请输入 6 位数字验证码',
      submit: '确认',
      submitting: '提交中...',
      loadError: '加载失败，点一下重试',
      retry: '重试',
      password: {
        title: '设置 / 修改密码',
        newPasswordPlaceholder: '设置新密码（6-32 位）',
        confirmPasswordPlaceholder: '再次输入新密码',
        passwordInvalid: '密码长度需在 6-32 位之间',
        passwordMismatch: '两次输入的密码不一致',
        noEmailHint: '当前未绑定邮箱，仅可用手机验证',
        successToast: '密码已更新',
      },
      phone: {
        title: '修改手机号',
        currentLabel: '当前手机号',
        newPhonePlaceholder: '请输入新手机号',
        phoneInvalid: '请输入正确的手机号',
        successToast: '手机号已更新',
      },
      email: {
        title: '绑定 / 修改邮箱',
        currentLabel: '当前邮箱',
        currentUnbound: '未绑定',
        newEmailPlaceholder: '请输入邮箱地址',
        emailInvalid: '请输入正确的邮箱地址',
        successToast: '邮箱已更新',
      },
    },
```

- [ ] **Step 2: 新建 useCountdown** — `src/app/(main)/profile/_components/useCountdown.ts`：

```ts
'use client';

import { useCallback, useEffect, useState } from 'react';

/** 简单倒计时：start(seconds) 启动，每秒自减到 0。 */
export function useCountdown(): { seconds: number; start: (seconds: number) => void } {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [seconds]);

  const start = useCallback((value: number) => {
    setSeconds(value);
  }, []);

  return { seconds, start };
}
```

- [ ] **Step 3: 校验类型**

Run: `pnpm run check:types`
Expected: PASS（仅新增）。

- [ ] **Step 4: 提交**

```bash
git add src/content/copy.ts "src/app/(main)/profile/_components/useCountdown.ts"
git commit -m "feat(个人中心): 安全表单文案与倒计时 hook"
```

---

## Task 4: 修改密码页

**Files:**
- Create: `src/app/(main)/profile/_components/ChangePasswordClient.tsx`
- Create: `src/app/(main)/profile/settings/password/page.tsx`

**流程：** 载入 account_info（取本人 phone/email、是否有邮箱）→ 选通道（手机 / 邮箱，邮箱未绑定则禁用）→ 发码（手机经 `CaptchaDialog` gate、邮箱直发）→ 填 code + 新密码 + 确认 → 提交：先 `verify*Code(scene=reset_pwd)`，成功后 `changePassword({phone|email})`。

- [ ] **Step 1: 新建 ChangePasswordClient** — 写入：

```tsx
'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import {
  changePassword,
  getAccountInfo,
  sendEmailCode,
  sendSmsCode,
  verifyEmailCode,
  verifySmsCode,
} from '@/libs/api/account';
import { isValidCode, passwordSchema, sanitizeCode } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

type Channel = 'phone' | 'email';

export function ChangePasswordClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();
  const { seconds, start } = useCountdown();
  const mountedRef = useRef(true);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [channel, setChannel] = useState<Channel>('phone');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setPhone(result.data.phone);
        setEmail(result.data.email);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const hasEmail = email.length > 0;

  const sendSms = async () => {
    setSending(true);
    const result = await sendSmsCode(phone, 'reset_pwd');
    if (!mountedRef.current) {
      return;
    }
    setSending(false);
    if (result.ok) {
      start(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSendCode = async () => {
    if (seconds > 0 || sending) {
      return;
    }
    if (channel === 'phone') {
      setCaptchaOpen(true);
      return;
    }
    setSending(true);
    const result = await sendEmailCode(email, 'reset_pwd');
    if (!mountedRef.current) {
      return;
    }
    setSending(false);
    if (result.ok) {
      start(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSubmit = async () => {
    if (!isValidCode(code)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    if (!passwordSchema.safeParse(newPassword).success) {
      Toast.show({ icon: 'fail', content: copy.password.passwordInvalid });
      return;
    }
    if (newPassword !== confirmPassword) {
      Toast.show({ icon: 'fail', content: copy.password.passwordMismatch });
      return;
    }
    setSubmitting(true);
    const verify =
      channel === 'phone'
        ? await verifySmsCode(phone, code, 'reset_pwd')
        : await verifyEmailCode(email, code, 'reset_pwd');
    if (!mountedRef.current) {
      return;
    }
    if (!verify.ok) {
      setSubmitting(false);
      Toast.show({ icon: 'fail', content: verify.error.message });
      return;
    }
    const result = await changePassword({
      newPassword,
      confirmPassword,
      ...(channel === 'phone' ? { phone } : { email }),
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: result.error.message });
      return;
    }
    Toast.show({ icon: 'success', content: copy.password.successToast });
    window.setTimeout(() => {
      if (mountedRef.current) {
        router.back();
      }
    }, 600);
  };

  const sendLabel = sending
    ? copy.sending
    : seconds > 0
      ? copy.countdownTemplate(seconds)
      : copy.sendCode;

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={copy.password.title} />
      <section className="flex flex-col gap-4 px-4 py-4">
        <div className="flex gap-2">
          <button
            className={`h-9 flex-1 rounded-sy-full text-sm transition-colors ${channel === 'phone' ? 'bg-sy-primary text-sy-primary-foreground' : 'bg-sy-bg-card text-sy-text-secondary'}`}
            onClick={() => {
              setChannel('phone');
            }}
            type="button"
          >
            {copy.channelPhone}
          </button>
          <button
            className={`h-9 flex-1 rounded-sy-full text-sm transition-colors disabled:opacity-50 ${channel === 'email' ? 'bg-sy-primary text-sy-primary-foreground' : 'bg-sy-bg-card text-sy-text-secondary'}`}
            disabled={!hasEmail}
            onClick={() => {
              setChannel('email');
            }}
            type="button"
          >
            {copy.channelEmail}
          </button>
        </div>
        {!hasEmail ? (
          <p className="text-xs text-sy-text-placeholder">{copy.password.noEmailHint}</p>
        ) : null}

        <div className="flex gap-2">
          <input
            className={INPUT_CLASS}
            inputMode="numeric"
            onChange={(event) => {
              setCode(sanitizeCode(event.target.value));
            }}
            placeholder={copy.codePlaceholder}
            value={code}
          />
          <button
            className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={sending || seconds > 0}
            onClick={() => {
              void handleSendCode();
            }}
            type="button"
          >
            {sendLabel}
          </button>
        </div>

        <input
          className={INPUT_CLASS}
          onChange={(event) => {
            setNewPassword(event.target.value);
          }}
          placeholder={copy.password.newPasswordPlaceholder}
          type="password"
          value={newPassword}
        />
        <input
          className={INPUT_CLASS}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
          }}
          placeholder={copy.password.confirmPasswordPlaceholder}
          type="password"
          value={confirmPassword}
        />

        <button
          className="mt-2 h-11 rounded-sy-full bg-sy-primary text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover disabled:opacity-50"
          disabled={submitting}
          onClick={() => {
            void handleSubmit();
          }}
          type="button"
        >
          {submitting ? copy.submitting : copy.submit}
        </button>
      </section>

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpen(false);
        }}
        onResolve={() => {
          setCaptchaOpen(false);
          void sendSms();
        }}
        open={captchaOpen}
        scene="reset_pwd"
      />
    </div>
  );
}
```

- [ ] **Step 2: 新建路由页** — `src/app/(main)/profile/settings/password/page.tsx`：

```tsx
import { ChangePasswordClient } from '../../_components/ChangePasswordClient';

export default function ChangePasswordPage() {
  return <ChangePasswordClient />;
}
```

- [ ] **Step 3: 校验类型**

Run: `pnpm run check:types`
Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add "src/app/(main)/profile/_components/ChangePasswordClient.tsx" "src/app/(main)/profile/settings/password/page.tsx"
git commit -m "feat(个人中心): 修改密码页（手机/邮箱验证）"
```

---

## Task 5: 修改手机号页

**Files:**
- Create: `src/app/(main)/profile/_components/ChangePhoneClient.tsx`
- Create: `src/app/(main)/profile/settings/phone/page.tsx`

**流程：** 载入 account_info（旧手机号）→ 填新手机号 → 发码到新手机（`CaptchaDialog` gate，scene=change_phone）→ 提交 `changePhone({oldPhone, newPhone, newCode})`。

- [ ] **Step 1: 新建 ChangePhoneClient** — 写入：

```tsx
'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import { changePhone, getAccountInfo, sendSmsCode } from '@/libs/api/account';
import { maskPhone } from '@/libs/account/mask';
import { isValidCode, isValidPhone, sanitizeCode, sanitizePhone } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

export function ChangePhoneClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();
  const { seconds, start } = useCountdown();
  const mountedRef = useRef(true);

  const [oldPhone, setOldPhone] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setOldPhone(result.data.phone);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sendSms = async () => {
    setSending(true);
    const result = await sendSmsCode(newPhone, 'change_phone');
    if (!mountedRef.current) {
      return;
    }
    setSending(false);
    if (result.ok) {
      start(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSendCode = () => {
    if (seconds > 0 || sending) {
      return;
    }
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    setCaptchaOpen(true);
  };

  const handleSubmit = async () => {
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    if (!isValidCode(code)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmitting(true);
    const result = await changePhone({ oldPhone, newPhone, newCode: code });
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: result.error.message });
      return;
    }
    Toast.show({ icon: 'success', content: copy.phone.successToast });
    window.setTimeout(() => {
      if (mountedRef.current) {
        router.back();
      }
    }, 600);
  };

  const sendLabel = sending
    ? copy.sending
    : seconds > 0
      ? copy.countdownTemplate(seconds)
      : copy.sendCode;

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={copy.phone.title} />
      <section className="flex flex-col gap-4 px-4 py-4">
        <p className="text-xs text-sy-text-secondary">
          {copy.phone.currentLabel}：{oldPhone ? maskPhone(oldPhone) : '—'}
        </p>
        <input
          className={INPUT_CLASS}
          inputMode="numeric"
          onChange={(event) => {
            setNewPhone(sanitizePhone(event.target.value));
          }}
          placeholder={copy.phone.newPhonePlaceholder}
          value={newPhone}
        />
        <div className="flex gap-2">
          <input
            className={INPUT_CLASS}
            inputMode="numeric"
            onChange={(event) => {
              setCode(sanitizeCode(event.target.value));
            }}
            placeholder={copy.codePlaceholder}
            value={code}
          />
          <button
            className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={sending || seconds > 0}
            onClick={handleSendCode}
            type="button"
          >
            {sendLabel}
          </button>
        </div>
        <button
          className="mt-2 h-11 rounded-sy-full bg-sy-primary text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover disabled:opacity-50"
          disabled={submitting}
          onClick={() => {
            void handleSubmit();
          }}
          type="button"
        >
          {submitting ? copy.submitting : copy.submit}
        </button>
      </section>

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpen(false);
        }}
        onResolve={() => {
          setCaptchaOpen(false);
          void sendSms();
        }}
        open={captchaOpen}
        scene="change_phone"
      />
    </div>
  );
}
```

- [ ] **Step 2: 新建路由页** — `src/app/(main)/profile/settings/phone/page.tsx`：

```tsx
import { ChangePhoneClient } from '../../_components/ChangePhoneClient';

export default function ChangePhonePage() {
  return <ChangePhoneClient />;
}
```

- [ ] **Step 3: 校验类型**

Run: `pnpm run check:types`
Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add "src/app/(main)/profile/_components/ChangePhoneClient.tsx" "src/app/(main)/profile/settings/phone/page.tsx"
git commit -m "feat(个人中心): 修改绑定手机号页"
```

---

## Task 6: 绑定 / 修改邮箱页

**Files:**
- Create: `src/app/(main)/profile/_components/BindEmailClient.tsx`
- Create: `src/app/(main)/profile/settings/email/page.tsx`

**流程：** 载入 account_info（当前邮箱）→ 填新邮箱 → 发码到新邮箱（直发，scene=bind_email）→ 提交 `bindEmail({email, code, oldEmail?})`（换绑带旧邮箱、首次留空）。

- [ ] **Step 1: 新建 BindEmailClient** — 写入：

```tsx
'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { bindEmail, getAccountInfo, sendEmailCode } from '@/libs/api/account';
import { isValidCode, sanitizeCode } from '@/validations/auth';
import { isValidEmail } from '@/validations/account';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

export function BindEmailClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();
  const { seconds, start } = useCountdown();
  const mountedRef = useRef(true);

  const [oldEmail, setOldEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setOldEmail(result.data.email);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleSendCode = async () => {
    if (seconds > 0 || sending) {
      return;
    }
    if (!isValidEmail(newEmail)) {
      Toast.show({ icon: 'fail', content: copy.email.emailInvalid });
      return;
    }
    setSending(true);
    const result = await sendEmailCode(newEmail, 'bind_email');
    if (!mountedRef.current) {
      return;
    }
    setSending(false);
    if (result.ok) {
      start(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSubmit = async () => {
    if (!isValidEmail(newEmail)) {
      Toast.show({ icon: 'fail', content: copy.email.emailInvalid });
      return;
    }
    if (!isValidCode(code)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmitting(true);
    const result = await bindEmail({
      email: newEmail,
      code,
      ...(oldEmail ? { oldEmail } : {}),
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: result.error.message });
      return;
    }
    Toast.show({ icon: 'success', content: copy.email.successToast });
    window.setTimeout(() => {
      if (mountedRef.current) {
        router.back();
      }
    }, 600);
  };

  const sendLabel = sending
    ? copy.sending
    : seconds > 0
      ? copy.countdownTemplate(seconds)
      : copy.sendCode;

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={copy.email.title} />
      <section className="flex flex-col gap-4 px-4 py-4">
        <p className="text-xs text-sy-text-secondary">
          {copy.email.currentLabel}：{oldEmail || copy.email.currentUnbound}
        </p>
        <input
          className={INPUT_CLASS}
          inputMode="email"
          onChange={(event) => {
            setNewEmail(event.target.value.trim());
          }}
          placeholder={copy.email.newEmailPlaceholder}
          type="email"
          value={newEmail}
        />
        <div className="flex gap-2">
          <input
            className={INPUT_CLASS}
            inputMode="numeric"
            onChange={(event) => {
              setCode(sanitizeCode(event.target.value));
            }}
            placeholder={copy.codePlaceholder}
            value={code}
          />
          <button
            className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={sending || seconds > 0}
            onClick={() => {
              void handleSendCode();
            }}
            type="button"
          >
            {sendLabel}
          </button>
        </div>
        <button
          className="mt-2 h-11 rounded-sy-full bg-sy-primary text-sm font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover disabled:opacity-50"
          disabled={submitting}
          onClick={() => {
            void handleSubmit();
          }}
          type="button"
        >
          {submitting ? copy.submitting : copy.submit}
        </button>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 新建路由页** — `src/app/(main)/profile/settings/email/page.tsx`：

```tsx
import { BindEmailClient } from '../../_components/BindEmailClient';

export default function BindEmailPage() {
  return <BindEmailClient />;
}
```

- [ ] **Step 3: 校验类型**

Run: `pnpm run check:types`
Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add "src/app/(main)/profile/_components/BindEmailClient.tsx" "src/app/(main)/profile/settings/email/page.tsx"
git commit -m "feat(个人中心): 绑定/修改邮箱页"
```

---

## Task 7: 全量验证

**Files:** 无新增

- [ ] **Step 1: 类型检查**

Run: `pnpm run check:types`
Expected: PASS。

- [ ] **Step 2: 全量测试**

Run: `pnpm run test`
Expected: PASS（含 `account.test.ts` / `account`(mask) / `validations/account.test.ts`）。

- [ ] **Step 3: 定向质量门**

Run: `pnpm exec ultracite check --type-aware --type-check "src/libs/api/account.ts" "src/validations/account.ts" "src/app/(main)/profile/_components/ChangePasswordClient.tsx" "src/app/(main)/profile/_components/ChangePhoneClient.tsx" "src/app/(main)/profile/_components/BindEmailClient.tsx" "src/app/(main)/profile/_components/useCountdown.ts"`
Expected: PASS。

- [ ] **Step 4: 文案硬编码扫描**

Run: `pnpm exec rg "[一-鿿]" "src/app/(main)/profile/_components/ChangePasswordClient.tsx" "src/app/(main)/profile/_components/ChangePhoneClient.tsx" "src/app/(main)/profile/_components/BindEmailClient.tsx"`
Expected: 仅命中注释与 `'—'` 占位符（无用户可见中文字面量）。

- [ ] **Step 5: 提交（若 ultracite 自动整理 import 等）**

```bash
git add -A
git commit -m "chore(个人中心): 账号安全验证页质量门收尾"
```

---

## Self-Review（已核对）

- **Spec 覆盖**：改密码（手机/邮箱验证，Task 4）、换手机（Task 5）、绑定/修改邮箱（Task 6）、scene 统一 `reset_pwd`/`change_phone`/`bind_email`（Task 1/2）、首次绑定 `old_email` 省略（Task 2/6）、复用 CaptchaDialog 含 not-needed 兜底（Task 4/5）。
- **占位扫描**：无 TODO / TBD；改代码步骤均含完整代码。
- **类型一致性**：adapter 导出 `sendSmsCode/verifySmsCode/sendEmailCode/verifyEmailCode/changePassword/changePhone/bindEmail` 与三页面、测试引用一致；`SmsScene`/`EmailScene` 取值与各页传参一致；`CaptchaScene` 扩展后 `CaptchaDialog scene="reset_pwd"|"change_phone"` 合法。
- **跨模块复用**：`CaptchaDialog` 按路径从 `(auth)/login/_components` 导入；功能可用，惟属跨路由 `_components` 引用，建议后续把它提升到 `src/components/` 再统一（不在本计划，避免改 auth）。
- **验证点**：见顶部「验证点」——`graph_captcha` 是否支持新 scene 需联调确认；若返回非 not-needed 错误，改为「直发→2007 再开 captcha 重试」。
- **依赖**：本计划依赖 Plan 2 的 `account.ts`（`makeBackendError`/`postBackendJson` 导入、`getAccountInfo`）与 `mask.ts`；须在 Plan 2 之后执行。
- **验证缺口**：发码/验证/提交的页面交互无单测，靠 adapter 单测 + 真机/Playwright 验收（移动端验收属阶段计划 Phase 7）。
