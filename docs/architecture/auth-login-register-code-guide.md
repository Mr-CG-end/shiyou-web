---
title: 登录注册模块代码导览
status: active
owner: frontend
scope: architecture
updated: 2026-05-16
---

# 登录注册模块代码导览

本文帮助快速理解食友 ShiYou 前台登录 / 注册模块的代码结构、状态流、API mock、登录态和跳转逻辑。产品流程以 `docs/design/auth-login-register/auth-flow.md` 为准，UI 规格以 `docs/design/auth-login-register/ui-spec.md` 为准。

## 模块入口

登录注册页路由是 `/login`，入口文件是 `src/app/(auth)/login/page.tsx`。

页面使用 query 表达入口状态：

- `/login?tab=code`：验证码登录 / 注册，默认入口。
- `/login?tab=password`：手机号密码登录。
- `/login?tab=code&redirect=/post/publish`：登录成功后回跳到站内目标页。

`safeRedirect` 会把不安全的 redirect 输入降级为 `/`，避免跳转到外链、协议相对路径或伪协议路径。页面加载时会读取 `getSession()`；如果已有登录态，会直接 `router.replace(redirect)`。

## 组件树

核心组件树：

```txt
src/app/(auth)/login/page.tsx
├─ AuthBackground
└─ AuthFormPanel
   ├─ PhoneCodeForm
   │  ├─ CaptchaDialog
   │  └─ AccountBannedDialog
   ├─ PasswordLoginForm
   │  ├─ CaptchaDialog
   │  └─ AccountBannedDialog
   └─ AuthFooter
```

职责划分：

- `page.tsx`：读取 URL query，规范化默认 tab，处理已登录回跳和 tab 切换。
- `AuthBackground`：登录页顶部视觉背景和品牌信息。
- `AuthFormPanel`：维护协议勾选状态，渲染 tab 和当前表单。
- `PhoneCodeForm`：验证码登录 / 注册 UI。
- `PasswordLoginForm`：密码登录 UI。
- `AuthFooter`：用户协议、隐私政策、游客入口和安全提示。
- `CaptchaDialog`：当前是人机验证占位弹窗，正式上线前需要替换为真实组件。
- `AccountBannedDialog`：封禁账号提示弹窗。

## 状态流

### 验证码登录 / 注册

主要逻辑在 `usePhoneCodeForm`：

1. 用户输入手机号，`sanitizePhone` 只保留 11 位数字。
2. 点击获取验证码前，`canSendVerificationCode` 要求手机号有效、未倒计时、未发送中。
3. `sendVerificationCode` 调用 `/api/auth/send-code`。
4. 成功后设置 `hasSent=true`，按接口返回的 `cooldownSeconds` 开始倒计时。
5. 提交时检查手机号、6 位验证码和协议勾选。
6. `loginByCode` 调用 `/api/auth/login-by-code`。
7. 成功后 `setSession(result.data.session)`，Toast 提示登录成功或注册成功，再 `router.replace(redirect)`。

错误处理要点：

- `captcha_required`：打开人机验证弹窗；验证码登录场景下验证通过后会自动重新发送验证码。
- `code_expired`：提示验证码过期，清空验证码并把倒计时归零。
- `code_invalid`：提示验证码错误并清空验证码。
- `account_banned`：打开封禁弹窗。
- `rate_limited`、`network_error`：使用 Toast 提示。

### 密码登录

主要逻辑在 `usePasswordLoginForm`：

1. 用户输入手机号和密码，手机号会被数字化清洗。
2. 提交前检查手机号格式、密码长度和协议勾选。
3. `loginByPassword` 调用 `/api/auth/login-by-password`，可携带 `captchaToken`。
4. 成功后 `setSession(result.data.session)`，清空失败计数和 captcha token，再 `router.replace(redirect)`。

错误处理要点：

- `credentials_invalid`：增加本地失败计数，展示统一错误“手机号或密码不正确”，并清空密码。
- 多次失败且没有 captcha token 时，会先 Toast 提示用户确认输入；mock route 在指定场景下返回 `captcha_required`。
- `captcha_required`：打开人机验证弹窗；密码登录场景下验证通过后不自动提交，需要用户再次点击登录。
- `password_not_set`：当前提示为统一密码错误，避免暴露账号是否存在或是否设置密码。
- `account_banned`：打开封禁弹窗。

## 基础设施

- `src/libs/api/auth.ts`：只封装同源 API 调用点，不承载业务状态。
- `src/libs/api/client.ts`：封装 `postJson`，把网络错误、JSON 解析错误和 envelope 格式异常归一为 `network_error`。
- `src/types/auth.ts`：定义认证请求、响应、session 和错误码。
- `src/validations/auth.ts`：提供手机号、验证码、密码校验和输入清洗。
- `src/libs/auth/session.ts`：当前是 mock-only localStorage 登录态 helper，文件内已标注生产替换方向。
- `src/libs/auth/redirect.ts`：限制 redirect 只能是站内路径。
- `src/content/copy.ts`：集中管理登录注册模块中文文案。

## Mock API 与调试入口

当前 `src/app/api/auth/*` 是前端联调用 mock route，上线前需要替换或隔离。

测试验证码：

```txt
123456
```

常用 mock 手机号：

```txt
13800000000  已有用户成功登录
13900000000  新用户验证码登录后自动注册
13800000001  验证码过期
13800000002  密码登录多次失败后触发 captcha
13800000003  封禁账号
13800000004  发送验证码前触发 captcha
```

密码登录 mock 接受的密码：

```txt
shiyou123
```

推荐调试路径：

- `/login?tab=code`
- `/login?tab=password`
- `/login?tab=code&redirect=/profile`

调试时重点检查移动 H5 视口、console、tab 切换、倒计时、人机验证弹窗、封禁弹窗、协议未勾选提示和登录成功回跳。

## 后续阅读顺序

1. 先读 `src/app/(auth)/login/page.tsx`，理解 URL query 和回跳。
2. 再读 `AuthFormPanel`，理解 tab 和协议状态如何向表单传递。
3. 分别读 `usePhoneCodeForm` 与 `usePasswordLoginForm`，理解核心状态机。
4. 最后读 `src/app/api/auth/*` 与 `src/libs/auth/session.ts`，明确哪些是 mock-only 临时实现。
