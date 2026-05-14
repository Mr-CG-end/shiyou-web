---
title: 前台前端架构
status: active
owner: frontend
scope: architecture
updated: 2026-05-14
---

# 前台前端架构

本文记录 `shiyou-web` 当前前台 H5/Web 的稳定技术边界和目录组织。旧全栈技术设计只作为历史参考；本仓库不实现后台、后端、数据库、权限系统或运维部署。

## 项目边界

- 只实现食友 ShiYou 前台用户侧 H5/Web 页面、交互、样式、前端状态、API 调用点和错误状态。
- 不实现后台管理、服务端业务、数据库、Drizzle/ORM/migrations、RBAC、短信发送、Token 签发或榜单计算任务。
- 产品需求以 `docs/product/requirements.md` 为背景来源，前端实现边界以 `docs/product/frontend-scope.md` 为准。

## 技术栈

- Next.js App Router。
- React 与 TypeScript。
- Tailwind CSS 4。
- 原生 `fetch` 作为请求基础。
- Zod 用于表单和数据结构校验。
- `lucide-react` 用于轻量图标。
- `antd-mobile` 仅用于 Toast、Dialog、Popup、Picker、ImageUploader、InfiniteScroll 等复杂移动端交互控件。

## 目录职责

- `src/app`：Next.js 路由入口、布局、错误页和页面级组装。
- `src/components`：跨页面复用组件。
- `src/content`：集中管理页面文案、静态内容或展示配置。
- `src/libs`：第三方库适配、请求封装、环境入口等基础能力。
- `src/styles`：全局样式和 Tailwind 入口。
- `src/types`：跨模块共享类型。
- `src/utils`：纯工具函数。
- `src/validations`：Zod schema 和表单校验规则。

页面级业务逻辑优先靠近对应路由或组件放置；只有确实被多个页面复用时，再提升到共享目录。

### App Router 组件放置

- 路由组级共享组件放在对应路由组的 `_components` 目录中，例如 `src/app/(main)/_components` 只放前台主框架内跨页面复用的组件。
- 页面或模块私有组件优先放在对应路由段下的 `_components` 目录中，例如 `src/app/(main)/profile/_components`。
- 首页没有独立 `home` 路由段，首页私有组件放在 `src/app/(main)/_home`，由 `src/app/(main)/page.tsx` 就近引用。
- 搜索、通知、发布、榜单等后续模块新增组件时，默认放在各自路由段的 `_components` 下；只有被多个模块复用后，才提升到 `src/app/(main)/_components` 或 `src/components`。

## 路由约定

- `/`：首页。
- `/login`：登录 / 注册页。
- `/profile/settings`：个人设置和账号安全入口。

认证页使用 query 表达入口状态：

- `/login?tab=code`：验证码登录 / 注册。
- `/login?tab=password`：密码登录。
- `/login?tab=code&redirect=/post/publish`：登录成功后回跳。

`redirect` 只能接受站内路径，不能接受外链或 `//` 开头的路径。

## 认证策略

- 登录页只保留两个 tab：`验证码登录 / 注册` 和 `密码登录`。
- 默认进入 `验证码登录 / 注册`。
- 未注册手机号验证码校验成功后，由服务端自动创建账号并登录。
- 已注册手机号验证码校验成功后直接登录。
- “没有账号？”和“忘记密码？”都切换到 `验证码登录 / 注册`。
- 密码设置、重设、邮箱绑定和账号注销放在个人设置中处理。

## 数据边界

- 前端只依赖 API 契约，不假设数据库结构。
- 服务端负责验证码发送、密码校验、自动注册、Token 签发、账号状态判断和风控限流。
- 前端负责表单校验、倒计时、提交状态、错误展示、登录态调用点和登录后回跳。

## 状态与渲染

- URL query 用于可分享、可回退的页面状态，例如登录 tab、redirect。
- 组件内部状态用于输入框、弹窗、倒计时和提交中状态。
- 不默认引入全局状态管理库；只有跨页面共享且 URL 或服务端数据不能自然表达时，再评估是否新增。

## 验证方式

架构或路由变更至少需要做以下低成本检查：

- `pnpm run check:types`
- `pnpm run lint`
- 关键页面可访问和主要状态可切换时，补充本地浏览器检查。
