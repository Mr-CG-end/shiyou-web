---
title: 登录注册模块阶段计划
status: draft
owner: frontend
scope: plans
updated: 2026-05-16
---

# 登录注册模块阶段计划

本文记录前台登录 / 注册模块当前完成度、已知缺口、后续阶段任务和验收方式。登录注册产品与 UI 规则以 `docs/product/requirements.md`、`docs/product/frontend-scope.md`、`docs/design/auth-login-register/auth-flow.md` 和 `docs/design/auth-login-register/ui-spec.md` 为准。

## 当前完成度

已完成的前端能力：

- `/login` 页面支持 `验证码登录 / 注册` 与 `密码登录` 两个 tab，默认进入验证码登录 / 注册。
- `tab=code`、`tab=password` 和 `redirect` query 已接入；已登录用户访问登录页会回跳到安全 redirect 目标。
- 验证码登录 / 注册表单已覆盖手机号输入、验证码输入、发送验证码、60 秒倒计时、提交中状态和自动注册成功提示。
- 密码登录表单已覆盖手机号输入、密码输入、显示 / 隐藏密码、提交中状态和失败后的人机验证提示。
- 协议勾选校验、封禁弹窗、人机验证占位弹窗、Toast 错误提示和登录成功回跳已接入。
- `src/libs/auth/redirect.ts` 已限制 redirect 只能指向站内路径。
- `src/libs/auth/session.ts` 已提供 mock-only localStorage 登录态 helper。
- `src/app/api/auth/*` 已提供前端联调用 mock API route，覆盖发送验证码、验证码登录 / 注册和密码登录。
- `src/content/copy.ts` 已集中管理登录注册页面中文文案。

## 待完成项

需要后续补齐的前端工作：

- 用真实后端认证契约替换或移除 `src/app/api/auth/*` mock-only route。
- 后端登录态方案确定后，替换 `src/libs/auth/session.ts` 的 localStorage 临时实现。
- 接入真实 GoCaptcha / 人机验证组件，替换 `CaptchaDialog` 当前占位交互。
- 补齐未覆盖错误码的 UI 处理，尤其是 `phone_locked`、`account_deactivated`、`captcha_invalid`、`send_failed`。
- 忘记密码切换到验证码登录 / 注册后，补齐“登录后可在个人设置页重设密码”的明确提示。
- 补齐测试覆盖：`login-by-code` mock route、表单 hooks、关键表单交互和错误状态。
- 补充移动 H5 验收记录：iPhone 视口截图、console 检查、tab 切换、倒计时、人机验证、封禁弹窗和登录后回跳。

明确不属于本仓库实现范围：

- 短信验证码发送、验证码校验、频控策略计算和锁定执行。
- 密码加密存储、Token 签发、刷新 Token 或 cookie 登录态签发。
- 自动注册落库、默认昵称生成落库、封禁执行和账号状态判断。

## 阶段计划

### Phase 1：前端状态与错误处理补齐

目标：让当前 mock 阶段的前端状态表达和产品 / UI 规格一致。

- 梳理 `AuthErrorCode` 与 UI 处理的映射，补齐未处理错误码的文案和展示方式。
- 为忘记密码入口补充登录后重设密码提示，保持用户仍通过验证码登录 / 注册完成身份验证。
- 检查验证码过期、错误、发送失败、频控、封禁和人机验证状态是否都保留用户必要输入。

验收：

- `pnpm run check:types`
- 手动检查 `/login?tab=code` 与 `/login?tab=password` 的错误状态展示。

### Phase 2：测试覆盖补齐

目标：用 Vitest 固化登录注册核心行为，降低后续接真实接口时的回归风险。

- 为 `src/app/api/auth/login-by-code/route.ts` 补 mock route 测试。
- 为 `safeRedirect`、session helper 已有测试保持不回退。
- 为验证码登录和密码登录的 hook 或组件交互补测试，覆盖校验失败、协议未勾选、发送验证码、倒计时、captcha、封禁和成功回跳。

验收：

- `pnpm run test`
- 必要时补充 `pnpm run check:types`

### Phase 3：真实认证契约对接

目标：把当前前端联调用 mock 接口替换为真实后端契约。

- 与后端确认发送验证码、验证码登录 / 注册、密码登录的请求字段、响应 envelope、错误码和登录态返回方式。
- 更新 `src/types/auth.ts`、`src/libs/api/auth.ts` 和表单错误处理，使 mock 与真实契约一致。
- 根据后端登录态方案替换 localStorage 临时 session：若使用 httpOnly cookie，前端只保存必要用户信息；若使用 bearer token，重新评估存储策略。
- 移除或隔离 mock-only API route，避免生产环境误用。

验收：

- `pnpm run lint`
- `pnpm run check:types`
- `pnpm run test`
- 联调环境完成验证码登录 / 注册、密码登录、封禁、频控和登录后回跳验证。

### Phase 4：移动 H5 验收

目标：确认登录注册页面在移动 H5 真实浏览器环境可用。

- 使用 iPhone 尺寸视口检查 `/login?tab=code`、`/login?tab=password` 和带 `redirect` 的入口。
- 截图核对 UI spec 关键视觉：背景、圆角面板、tab、输入框、主按钮、协议区、游客入口和安全提示。
- 读取 console，确认没有关键运行时错误。
- 手动验证 tab 切换、倒计时、人机验证弹窗、封禁弹窗、协议校验、成功登录回跳。

验收：

- 保留截图或记录验收结论。
- 记录所有影响用户完成登录 / 注册的阻塞问题，并进入后续修复任务。

## 当前优先级

推荐先做 Phase 1 和 Phase 2。原因是当前页面已经具备基本可用流程，但错误状态和测试覆盖还不足；先补齐这些低成本保障，再进入真实后端契约对接，会更稳。
