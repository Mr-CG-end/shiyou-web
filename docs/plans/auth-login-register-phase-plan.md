---
title: 登录注册模块阶段计划
status: in_progress
owner: frontend
scope: plans
updated: 2026-05-26
---

> 登录注册旧 mock route 已在真实接口接入后清理；当前联调以 `.env.local` / `NEXT_PUBLIC_API_BASE_URL` 指向的测试环境和 `/api/backend` 同源代理为准。

# 登录注册模块阶段计划

本文记录前台登录 / 注册模块当前完成度、已知缺口、后续阶段任务和验收方式。登录注册产品与 UI 规则以 `docs/product/requirements.md`、`docs/product/frontend-scope.md`、`docs/design/auth-login-register/auth-flow.md` 和 `docs/design/auth-login-register/ui-spec.md` 为准。

## 当前完成度

已完成的前端能力：

- `/login` 页面支持 `验证码登录 / 注册` 与 `密码登录` 两个 tab，默认进入验证码登录 / 注册。
- `tab=code`、`tab=password` 和 `redirect` query 已接入；已登录用户访问登录页会回跳到安全 redirect 目标。
- 验证码登录 / 注册表单已覆盖手机号输入、验证码输入、发送验证码、60 秒倒计时、提交中状态和登录成功提示；自动注册差异化提示文案已预留，但当前真实契约暂未提供新老用户标识，暂不作为手动通过标准。
- 密码登录表单已覆盖手机号输入、密码输入、显示 / 隐藏密码、提交中状态和失败后的人机验证提示。
- 协议勾选校验、封禁弹窗、人机验证占位弹窗、Toast 错误提示和登录成功回跳已接入。
- `src/libs/auth/redirect.ts` 已限制 redirect 只能指向站内路径。
- `src/libs/auth/session.ts` 已切换为内存 access-token 登录态 helper，并通过后端 refresh-token Cookie 恢复短期 token。
- 历史 `src/app/api/v1/auth/*` 和 `src/app/api/auth/*` 登录注册 mock-only route 已清理，避免生产或联调时误用。
- `src/content/copy.ts` 已集中管理登录注册页面中文文案。
- `phone_locked`、`account_deactivated`、`captcha_invalid`、`send_failed` 已接入登录注册 UI 错误映射。
- 忘记密码入口切换到验证码登录 / 注册后，会提示用户登录后可在个人设置页重设密码。
- 登录注册核心错误映射、tab 状态和真实后端契约 adapter 已有 Vitest 覆盖。
- 真实认证基础链路已接入：`src/libs/api/auth.ts` 使用 `/api/v1/graph_captcha`、`/api/v1/graph_captcha/validator`、`/api/v1/sms_captcha`、`/api/v1/auth/login_sms`、`/api/v1/auth/login_password`、`/api/v1/auth/refresh`；`src/libs/auth/device.ts` 负责生成并持久化前端 `device_id`。
- `CaptchaDialog` 已从点击式 mock 验证切换为前端自控的滑块 / 拼图验证；验证码登录场景下，每次点击「获取验证码」都会先打开人机验证，验证通过后才请求短信验证码。
- 本地开发已新增同源后端代理 `src/app/api/backend/[...path]/route.ts`，用于把浏览器请求转发到 `NEXT_PUBLIC_API_BASE_URL`，避免测试环境 CORS 并保留 Cookie 刷新 token 通道。
- 移动 H5 真机验收已完成：iPhone 视口下 `/login?tab=code`、`/login?tab=password` 与带 `redirect` 的入口 UI 与交互符合 spec，键盘弹起不遮挡输入与主按钮，自控滑块 / 拼图手势可用，封禁与人机验证弹窗层级正常，console 无关键运行时错误。

## 待完成项

需要后续补齐的前端工作：

- 登录态已从 localStorage 临时实现切换为内存 session；当前登录接口只保存 `AccessToken` / `AccessTokenExpire`，用户资料后续由个人中心接口单独获取。后续仍需接入后端登出接口，用于清理 HttpOnly refresh token Cookie。
- 补齐登出流程：后端需提供清理 `refresh_token` HttpOnly Cookie 的登出接口，前端再把 `clearSession()` 与真实登出请求串起来。
- `/api/v1/auth/refresh` 已按 Cookie 通道验通：登录响应会写入 `refresh_token` Cookie，使用 `localhost` 域名调用刷新接口可返回新的 `AccessToken`。注意当前后端 Cookie 为 `Domain=localhost`，用 `127.0.0.1` 访问时浏览器不会保存该 Cookie。

明确不属于本仓库实现范围：

- 短信验证码发送、验证码校验、频控策略计算和锁定执行。
- 密码加密存储、Token 签发、刷新 Token 或 cookie 登录态签发。
- 自动注册落库、默认昵称生成落库、封禁执行和账号状态判断。

## 阶段计划

### Phase 1：前端状态与错误处理补齐（已完成，2026-05-23）

目标：让当前 mock 阶段的前端状态表达和产品 / UI 规格一致。

- 梳理 `AuthErrorCode` 与 UI 处理的映射，补齐未处理错误码的文案和展示方式。
- 为忘记密码入口补充登录后重设密码提示，保持用户仍通过验证码登录 / 注册完成身份验证。
- 检查验证码过期、错误、发送失败、频控、封禁和人机验证状态是否都保留用户必要输入。

验收：

- `pnpm run check:types`
- 核心错误映射由 `src/app/(auth)/login/_components/auth-error-actions.test.ts` 固化。
- 按下文「dev mock 手动验收清单」逐条在 dev 环境点一遍，确认 Toast / 弹窗 / 表单状态 UI 没有遮挡、错位、文案换行溢出。

执行记录：

- 新增登录注册错误映射 helper，统一验证码发送、验证码登录和密码登录的 UI 动作。
- 新增忘记密码 tab 状态 helper 和登录后重设密码提示。
- 保持特殊错误状态下手机号等必要输入不被误清空。

### Phase 2：测试覆盖补齐（已完成，2026-05-23）

目标：用 Vitest 固化登录注册核心行为，降低后续接真实接口时的回归风险。

- 保持认证 adapter、表单状态和错误映射测试不回退。
- 为 `safeRedirect`、session helper 已有测试保持不回退。
- 为验证码登录和密码登录的 hook 或组件交互补测试，覆盖校验失败、协议未勾选、发送验证码、倒计时、captcha、封禁和成功回跳。

验收：

- `pnpm run test`
- `pnpm run check:types`

执行记录：

- 新增 `auth-error-actions.test.ts`，覆盖 `phone_locked`、`account_deactivated`、`captcha_invalid`、`send_failed` 等 UI 映射。
- 新增 `auth-tabs.test.ts`，覆盖登录 tab query 归一和忘记密码提示触发规则。
- 扩展 `src/libs/api/auth.test.ts`，覆盖 2107、2108、2109、2110 后端错误码到前端错误码的映射。
- 旧 route 契约测试随 mock-only route 清理移除，真实接口路径、请求字段和错误映射由 `src/libs/api/auth.test.ts` 覆盖。

### Phase 3：真实认证契约对接（核心完成，2026-05-25）

目标：把当前前端联调用 mock 接口替换为真实后端契约。

- 与后端确认发送验证码、验证码登录 / 注册、密码登录的请求字段、响应 envelope、错误码和登录态返回方式。
- 确认验证码登录 / 注册成功时是否返回新老用户标识；若需要差异化展示「账号创建成功」，后端契约需提供可判断字段。
- 更新 `src/types/auth.ts`、`src/libs/api/auth.ts` 和表单错误处理，使前端类型与真实契约一致。
- 根据后端登录态方案使用内存 session 保存短期 token，并通过 refresh Cookie 恢复；当前登录接口只保存 token 和过期时长，用户信息不由登录接口承载。
- 移除 mock-only API route，避免生产环境误用。

验收：

- `pnpm run lint`
- `pnpm run check:types`
- `pnpm run test`
- 联调环境完成验证码登录 / 注册、密码登录、封禁、频控和登录后回跳验证。

测试环境契约探测记录（2026-05-23，`http://192.168.10.7:9090`）：

- `POST /api/v1/graph_captcha` 是真实请求人机验证接口。请求 `{ scene, device_id }`；成功返回 `{"code":200,"message":"成功","data":{"id","thumb_width","thumb_height","thumb_x","thumb_y","image","thumb"}}`，其中 `image` 和 `thumb` 是 data URL 图片。
- `POST /api/v1/graph_captcha/validator` 是真实校验人机验证接口。请求 `{ id, x, y, scene, device_id }`；使用返回的 `thumb_x/thumb_y` 直接提交仍返回 `{"code":2001,"message":"图形化验证码校验失败"}`，说明 `thumb_x/thumb_y` 不是可直接复用的验证答案，前端需要接真实滑块 / 拼图交互而不是当前点击式 mock。
- `POST /api/v1/sms_captcha` 是真实请求短信验证码接口。请求 `{ phone, scene, device_id }`；未通过图形验证码时当前测试环境返回 `{"code":2007,"message":"请先完成人机验证"}`。该接口不使用当前前端的 `captcha_token` 参数。
- `POST /api/v1/auth/login_sms` 路径存在。请求 `{ phone, code, device_id }`；当前测试 `13800000000 + 123456` 已返回成功 token，浏览器提交后可写入内存 session 并回跳。
- `POST /api/v1/auth/login_password` 路径存在。请求 `{ phone, password, device_id }`；当前测试账号 `17656192728 + 123456` 返回 `{"code":200,"message":"成功"}`，并返回 `data.AccessToken` / `data.AccessTokenExpire=900`。错误密码仍返回 `{"code":2102,"message":"手机号或密码错误"}`。
- `POST /api/v1/auth/refresh` 是真实刷新 token 路径；Apifox 文档显示从 Cookie 参数 `refresh_token` 读取，而非前端 body `{ token, device_id }`。当前用 `localhost:3001` 登录后同一会话调用 refresh 返回 `{"code":200,"message":"成功"}` 并带新的 `AccessToken`；用 `127.0.0.1:3001` 会因 Cookie `Domain=localhost` 不匹配而无法保存 Cookie，refresh 返回 `401` 与 `{"code":10004,"message":"登录身份已过期"}`。
- 当前测试环境错误码包括 `2001` 图形验证码校验失败、`2007` 需要人机验证、`2005` 短信验证码错误或过期、`2102` 手机号或密码错误、`10004` 登录身份过期，和前端 adapter 现有 `2101-2110` 映射不完全一致。`2002` 为 `CodeGraphCaptchaDeviceIDNotNeed`，含义是图形化验证身份凭证存在、不需要人机验证；前端将其映射为 `captcha_not_needed` 后直接继续当前登录流程。
- 结论：真实 API 基础适配已经落地，不能只改 base URL。已改 `src/libs/api/auth.ts` 的路径、成功码、错误码、字段映射，已替换 `CaptchaDialog` 为滑块 / 拼图式图形验证码，并将 refresh 改为 Cookie 模式。验证码登录、密码登录和 refresh Cookie 成功链路已有测试样例；登出清理 Cookie 仍需后端接口配套。

执行记录（2026-05-23）：

- 新增 `src/libs/auth/device.ts`：根据浏览器环境区分 `pc_`、`h5_`、`wx_` 前缀，并把 `device_id` 持久化到 localStorage，避免同一浏览器会话重复变化。
- 更新 `src/libs/api/auth.ts`：切换到真实测试环境路径；`sms_captcha` 请求体为 `{ phone, scene, device_id }`，不再发送旧的 `captcha_token`；`graph_captcha/validator` 请求体为 `{ id, x, y, scene, device_id }`。
- 更新错误码映射：`2001` 映射为 `captcha_invalid`，`2007` 映射为 `captcha_required`，`2005` 映射为 `code_invalid`，保留 `2102` 为 `credentials_invalid`；`2002` 映射为 `captcha_not_needed` 并继续当前流程，不触发重复验证。
- 更新 `CaptchaDialog`：使用前端自控滑块 / 拼图，把后端 `image/thumb/thumb_x/thumb_y/thumb_width/thumb_height` 映射到可拖动题目，拖动确认后提交用户最终滑块坐标。
- 更新验证码登录发送入口：每次点击「获取验证码」先校验手机号，再打开人机验证；验证通过后才自动请求短信验证码。
- 新增 `src/app/api/backend/[...path]/route.ts` 并调整 `src/libs/api/client.ts`：浏览器端在配置 `NEXT_PUBLIC_API_BASE_URL` 时走同源代理，服务端代理再转发到测试环境，避免 CORS，同时透传 Cookie。
- 本机新增 `.env.local` 指向 `NEXT_PUBLIC_API_BASE_URL=http://192.168.10.7:9090`，该文件被 `.gitignore` 忽略，仅用于当前联调机器。
- 清理历史 `src/app/api/v1/auth/*` 与 `src/app/api/auth/*` 登录注册 mock-only route；当前页面运行时只通过 `src/libs/api/auth.ts`、`src/libs/api/client.ts` 和 `/api/backend` 访问真实测试环境。
- 移除 `/api/backend` 内的开发验证码兜底 mock；测试环境不可达时直接返回网络错误，避免误把本地图当成真实后端题目。

验证记录（2026-05-23）：

- `pnpm run test -- src/libs/api/auth.test.ts src/libs/auth/device.test.ts`
- `pnpm run lint`
- `pnpm run check:types`
- 浏览器验收：在 `http://127.0.0.1:3000/login?tab=code` 输入 `13800000000` 后点击「获取验证码」，先弹出「人机验证」对话框；通过本地代理成功加载真实测试环境返回的滑块 / 拼图题目。为避免触发真实短信发送，本轮未代替用户完成滑块验证。

执行记录（2026-05-25）：

- 密码登录成功样例确认：`17656192728 + 123456` 返回 `{"code":200,"message":"成功"}`，并返回 `AccessToken` / `AccessTokenExpire=900`。
- Refresh Token Cookie 链路确认：使用 `localhost:3001` 登录后，同一会话调用 `/api/v1/auth/refresh` 返回 `{"code":200,"message":"成功"}` 和新的 `AccessToken`；使用 `127.0.0.1:3001` 会因后端 Cookie `Domain=localhost` 不匹配而失败。
- `src/libs/auth/session.ts` 从 token-only localStorage 临时实现切换为内存 access-token session，并通过 `restoreSession()` 使用 refresh-token Cookie 恢复短期 token。
- `CaptchaDialog` 改为前端自控滑块 / 拼图，移除 `go-captcha-react` 依赖；按钮与拼图块使用同一坐标，避免滑动速度不一致。
- `2002 CodeGraphCaptchaDeviceIDNotNeed` 映射为 `captcha_not_needed`，不再误触发重复人机验证。
- 新增跨 tab 共用手机号状态，验证码登录与密码登录之间切换时保留手机号输入。
- 已提交并推送登录模块相关改动：`cac1905 feat(登录): 接入真实认证与 Cookie 会话` -> `origin/feat/chenhao`。

验证记录（2026-05-25）：

- `pnpm run test -- src/libs/auth/session.test.ts src/libs/api/auth.test.ts src/libs/auth/redirect.test.ts "src/app/(auth)/login/_components/auth-error-actions.test.ts" "src/app/(auth)/login/_components/auth-tabs.test.ts" "src/app/(auth)/login/_components/auth-phone.test.ts"`：6 files passed，30 tests passed。
- `pnpm run check:types`
- `git diff --cached --check`
- 浏览器验收：`http://127.0.0.1:3001/login?tab=code` 可正常渲染；验证码弹窗按钮与拼图块 DOM 坐标已对齐；登录页异步恢复 session 后不会空白。

### Phase 4：移动 H5 真机验收（已完成，2026-05-26）

目标：确认登录注册页面在移动 H5 真机或真机视口下可用，仅保留桌面 dev 和 Vitest 无法验证的项。

- 使用 iPhone 真机或浏览器 iPhone 视口检查 `/login?tab=code`、`/login?tab=password` 和带 `redirect` 的入口。
- 截图核对 UI spec 关键视觉：背景、圆角面板、tab、输入框、主按钮、协议区、游客入口和安全提示。
- 验证键盘弹起后输入框、主按钮、协议勾选区是否被遮挡。
- 验证 antd-mobile 弹窗（封禁、人机验证占位）在小屏的层级和可关闭性。
- 在真机上验证当前自控滑块 / 拼图的手势体验。
- 读取 console，确认没有关键运行时错误。

注：tab 切换、倒计时、协议校验、错误码映射、登录后回跳由 Vitest 与 dev 桌面环境覆盖，不在本阶段重复验收。

验收：

- 保留截图或记录验收结论。
- 记录所有影响用户完成登录 / 注册的阻塞问题，并进入后续修复任务。

执行记录（2026-05-26）：

- iPhone 视口下逐项核对 `/login?tab=code`、`/login?tab=password` 与带 `redirect` 的入口；UI spec 关键视觉（背景、圆角面板、tab、输入框、主按钮、协议区、游客入口、安全提示）符合 `docs/design/auth-login-register/ui-spec.md`。
- 键盘弹起场景：输入框、主按钮、协议勾选区均未被遮挡。
- antd-mobile 封禁弹窗与人机验证滑块 / 拼图弹窗在小屏的层级、可关闭性与拖动手势可用。
- 浏览器 console 无关键运行时错误，仅有 antd-mobile `@use-gesture` 关于 `touch-action` 的开发期建议（不影响真机手势）。
- 未发现影响用户完成登录 / 注册的阻塞问题。

## 当前优先级

Phase 1 至 Phase 4 已全部完成，Phase 3 真实认证核心接入已推送到 `origin/feat/chenhao`，Phase 4 移动 H5 真机验收已通过。当前验证码登录、密码登录、refresh Cookie、错误码映射、图形验证码、内存 session 与移动端 UX 均已具备实现、测试覆盖与真机记录。仅剩等待后端提供登出清理 `refresh_token` Cookie 的接口，再把 `clearSession()` 与真实登出请求串起来。
