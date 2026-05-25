---
title: 登录注册模块代码导览
status: active
owner: frontend
scope: architecture
updated: 2026-05-25
---

# 登录注册模块代码导览

本文帮助快速理解食友 ShiYou 前台登录 / 注册模块的代码结构、状态流、真实 API 代理、登录态和跳转逻辑。产品流程以 `docs/design/auth-login-register/auth-flow.md` 为准，UI 规格以 `docs/design/auth-login-register/ui-spec.md` 为准。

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
- `CaptchaDialog`：滑块 / 拼图人机验证弹窗，渲染后端返回的图形题目并提交滑块坐标。
- `AccountBannedDialog`：封禁账号提示弹窗。

## 状态流

### 验证码登录 / 注册

主要逻辑在 `usePhoneCodeForm`：

1. 用户输入手机号，`sanitizePhone` 只保留 11 位数字。
2. 点击获取验证码前，`canSendVerificationCode` 要求手机号有效、未倒计时、未发送中。
3. 每次点击获取验证码都会先打开 `CaptchaDialog` 完成人机验证，验证通过后 `sendVerificationCode` 调用 `/api/v1/sms_captcha`，请求体为 `{ phone, scene: 'login_sms', device_id }`。
4. 成功后设置 `hasSent=true`，按接口返回的 `cooldownSeconds` 开始倒计时。
5. 提交时检查手机号、6 位验证码和协议勾选。
6. `loginByCode` 调用 `/api/v1/auth/login_sms`，API 层会补 `device_id`。
7. 成功后把后端 `AccessToken` / `AccessTokenExpire` 缓存在内存 session，调用 `setSession(result.data.session)`，Toast 提示登录成功，再 `router.replace(redirect)`。用户资料不由登录接口返回，后续由个人中心接口单独获取。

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
3. `loginByPassword` 调用 `/api/v1/auth/login_password`，请求体为 `{ phone, password, device_id }`。
4. 成功后把后端 `AccessToken` / `AccessTokenExpire` 缓存在内存 session，清空失败计数和 captcha token，再 `router.replace(redirect)`。

错误处理要点：

- `credentials_invalid`：增加本地失败计数，展示统一错误“手机号或密码不正确”，并清空密码。
- 多次失败且后端要求人机验证时，打开 `CaptchaDialog`；密码登录场景下验证通过后不自动提交，需要用户再次点击登录。
- `captcha_required`：打开人机验证弹窗；密码登录场景下验证通过后不自动提交，需要用户再次点击登录。
- `password_not_set`：当前提示为统一密码错误，避免暴露账号是否存在或是否设置密码。
- `account_banned`：打开封禁弹窗。

## 后端错误码契约与前端映射

后端错误码按模块分段。前端在 `mapBackendError`（`src/libs/api/auth.ts`）按数字码映射为 `AuthError['code']`，再由 `auth-error-actions.ts` 决定 UI 动作（字段错误 / Toast / 打开人机验证 / 打开封禁弹窗）。下表为当前已对齐的契约。

### 验证码模块 (2001-2099)

| 后端码 | 后端含义 | 前端 AuthError | UI 动作 |
| --- | --- | --- | --- |
| 2001 | 图形化验证码校验失败 | `captcha_invalid` | 弹窗内提示重新验证 |
| 2002 | 凭证已存在，不需要人机验证 | `captcha_not_needed` | 关闭验证弹窗并继续当前登录流程 |
| 2003 | 不存在该图形化验证码（题目过期/失效）| `captcha_invalid` | 弹窗内提示重新验证 |
| 2004 | 验证码场景不合理 | （默认 `unknown`）| 通用 Toast |
| 2005 | 短信验证码错误或已过期 | `code_invalid` | 验证码下方错误提示 |
| 2006 | 短信验证码请求太频繁 | `rate_limited` | 通用 Toast |
| 2007 | 需要人机验证 | `captcha_required` | 打开人机验证弹窗 |

### 用户模块 (2101-2199)

| 后端码 | 后端含义 | 前端 AuthError | UI 动作 |
| --- | --- | --- | --- |
| 2101 | 用户不存在 | `credentials_invalid` | 统一“手机号或密码不正确”，不暴露账号是否存在 |
| 2102 | 账号或密码错误 | `credentials_invalid` | 同上 |
| 2103 | 两次密码不一致（改密场景）| （默认 `unknown`）| 登录流程不出现 |
| 2104 | 新旧密码相同（改密场景）| （默认 `unknown`）| 登录流程不出现 |
| 2105 | 用户已被封禁 | `account_banned` | 打开封禁弹窗 |
| 2106 | 手机号已存在（注册场景）| （默认 `unknown`）| 登录流程不出现 |
| 2107-2109 | 管理端封禁参数 / 状态操作 | （默认 `unknown`）| 登录流程不出现 |
| 2110 | 密码登录失败次数过多 | `captcha_required` | 打开人机验证弹窗 |
| 2111 | 账号注销中 | `account_deactivated` | Toast「账号注销中，如需恢复请联系管理员」|

### 注意点

- **触发人机验证的码是 2007（需要人机验证）与 2110（密码失败次数过多），不是 2002**。2002 表示“凭证已存在、不需要人机验证”，前端将其映射为 `captcha_not_needed` 并关闭验证弹窗：验证码登录场景继续请求短信验证码，密码登录场景回到用户再次点击登录的步骤。
- **封禁码是 2105**；2106（手机号已存在）属注册场景，登录不会出现。
- **账号注销**：注销中返回 2111，提示联系管理员恢复；注销完成无错误码，不会到达前端。
- 前端仍保留 `code_expired` / `phone_locked` / `send_failed` 三个状态，但当前后端枚举无对应码（验证码过期已并入 2005）；后端如新增对应码，再在 `mapBackendError` 接入。

### Token 时长

登录 / 刷新接口返回的 `AccessTokenExpire` 为**秒级时长**（例如 900 表示 15 分钟），不是绝对时间戳；前端映射为 `AuthSession.accessTokenExpire`，目前随内存 session 一起保存、未参与过期判断。

Refresh Token 由后端通过 Cookie 管理，前端调用 `/api/v1/auth/refresh` 时发送空 JSON body，并依赖 `credentials: 'include'` 自动携带 Cookie。当前联调环境返回的 Cookie 为 `Domain=localhost`，因此刷新链路测试应使用 `http://localhost:3001`；如果使用 `http://127.0.0.1:3001`，浏览器不会保存该 Cookie，refresh 会返回登录身份过期。`src/libs/auth/session.ts` 不再把 token 写入 `localStorage`，页面刷新后由 `restoreSession()` 通过 refresh Cookie 恢复短期 access token。

## 基础设施

- `src/libs/api/auth.ts`：只封装真实认证 API 调用点，不承载业务状态。
- `src/libs/api/client.ts`：封装 `postBackendJson`，在浏览器端把真实接口路径转为 `/api/backend/...`，并把网络错误、JSON 解析错误和 envelope 格式异常归一为 `network_error`。
- `src/app/api/backend/[...path]/route.ts`：同源后端代理入口，读取 `NEXT_PUBLIC_API_BASE_URL` 后把请求转发到测试 / 后端环境，并透传必要的 Cookie 与响应头。
- `src/types/auth.ts`：定义认证请求、响应、session 和错误码。
- `src/validations/auth.ts`：提供手机号、验证码、密码校验和输入清洗。
- `src/libs/auth/session.ts`：当前是内存 access-token session helper，并通过 refresh-token Cookie 恢复登录态。
- `src/libs/auth/redirect.ts`：限制 redirect 只能是站内路径。
- `src/content/copy.ts`：集中管理登录注册模块中文文案。

## 真实 API 与调试入口

当前主登录链路不再提供 `src/app/api/v1/auth/*` 或 `src/app/api/auth/*` 登录注册 mock route。浏览器请求会先访问同源 `/api/backend/...`，再由 Next Route Handler 转发到 `NEXT_PUBLIC_API_BASE_URL` 指向的测试或后端环境；代理层也不再提供开发验证码兜底图，测试环境不可达时直接返回网络错误。单元测试只在 fetch 层 mock 响应，不提供可手动访问的登录注册 mock API。

本地联调需要确认 `.env.local` 或当前启动环境配置了：

```txt
NEXT_PUBLIC_API_BASE_URL=http://192.168.10.7:9090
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
4. 最后读 `src/libs/api/client.ts`、`src/app/api/backend/[...path]/route.ts` 与 `src/libs/auth/session.ts`，明确浏览器请求如何经同源代理转发，以及当前内存 access-token session 与 refresh Cookie 的边界。
