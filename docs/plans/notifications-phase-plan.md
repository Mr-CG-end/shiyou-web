---
title: 通知模块阶段计划
status: integration_pending
owner: frontend
scope: plans
updated: 2026-05-27
---

# 通知模块阶段计划

本文记录前台通知模块的当前完成度、需求边界、阶段任务、待解决问题和接口对齐清单。通知入口是底部主导航的「通知」Tab，路由 `/notifications`，实现位于 `src/app/(main)/notifications/`，列表数据上下文位于 `src/app/(main)/_notifications/NotificationsContext.tsx`，底部角标由 `src/app/(main)/_components/MainBottomNav.tsx` 渲染。设计依据 `docs/design/notifications/ui-spec.md`。

通知模块目前为**纯 mock 静态实现，尚未接入后端真实接口**（与首页 `src/libs/api/home.ts`、个人主页 `src/libs/api/profile.ts` 不同，本模块当前没有 `src/libs/api/notifications.ts` adapter）。

## 当前完成度

已完成的前端基础：

- `/notifications` 已委托到 `NotificationsClient`，私有组件集中在 `src/app/(main)/notifications/_components/`。
- 已实现顶部校园插画头图、分类 Tabs、通知卡片列表、未读红点、时间、右侧进入箭头和底部主导航。
- 已覆盖 normal / loading / empty / error 四态，以及切换 Tab 后的「当前分类暂无通知」空态。
- 通知卡片按 `type` 映射图标、Tab 归属和点击落点；`report_result` 在 v1 不可点击、不渲染进入箭头。
- 所有用户可见中文文案集中在 `appCopy.notificationsPage`，未散落硬编码。
- 底部角标读取 `NotificationsContext` 的 `unreadCount`，遵循 `0` 不显示 / `1-99` 显示数字 / `>99` 显示 `...` 规则；可访问名称走 `appCopy.mainNav.notificationsBadgeAriaLabel(count)`。
- 分类已从「全部 / 系统 / 审核 / 互动」四 Tab 收敛为「全部 / 系统（含审核）/ 互动」三 Tab，与后端 `type`（1-互动 / 2-系统含审核）对齐；审核类通知（`voucher_audit` / `review_audit` / `shop_status`）归入「系统」Tab。`docs/design/notifications/ui-spec.md` 已同步。
- 数据源为 `src/content/mock/notifications.ts` 的 `MOCK_NOTIFICATIONS`，纯函数 helper（`filterByTab`、`getUnreadCount`、`markAsRead`、`formatBadgeDisplay`、`normalizeTabParam`、`getNotificationHref`、`isClickableType`）均无 DOM 依赖。

## 待完成项

需要后续补齐的工作：

- 接入后端真实通知接口，新增 `src/libs/api/notifications.ts` adapter（列表、单条已读、批量已读），对齐字段映射与错误归一。
- 落地真实「未读总数」数据源，替换当前由全量 mock 列表派生角标的方案（详见下方问题清单）。
- 标记已读从当前「仅本地视觉切换」升级为调用真实 `PUT` 接口，并处理失败回滚。
- 列表分页接入（`page` / `size`），替换 v1 一次性渲染全部 mock 的策略。
- 时间渲染从 mock 内置 `time_display` 文案改为按 `created_at` 前端统一计算。
- 登录态拦截落地：当前 `NotificationsClient` 的鉴权 gate 被注释为 stub，需接入 `getSession()` 并在未登录时跳 `/login?redirect=/notifications`。
- websocket 实时角标方案的前端接线（在后端方案定稿后，详见下方问题清单）。
- 移动 H5 / 微信 WebView 真机验收记录（360px / 390px / 430px 视口、各状态截图或文字结论、console 检查）。

明确不属于通知模块的能力：

- 后端通知生成、推送任务、消息存储、`jsapi_ticket` / websocket 服务端实现。
- 短信推送、App 推送、「全部已读」「删除通知」等 spec 已排除的能力。
- 审核流程、举报处理、店铺确认、账号注销等业务本身；通知只负责承接这些业务产生的消息和跳转入口。
- 后台管理端、数据库、RBAC、排行计算任务。

## 设计风格约束

通知模块后续修改必须延续现有设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/notifications/ui-spec.md` 和参考图优先，其次是 ShiYou token（`src/styles/global.css`）。
- 保持暖色校园美食社区气质：米白背景、柔和粉色主色、白色圆角通知卡片、轻阴影、顶部校园插画、手绘风通知图标。
- 样式优先使用 `bg-sy-*`、`text-sy-*`、`border-sy-*`、`rounded-sy-*`、`shadow-sy-*` token；不引入随机 hex 色、重阴影、深色科技风或冷色 SaaS 面板。
- `antd-mobile` 只承接 Tabs、Skeleton、Toast 等移动端交互能力；卡片和状态骨架继续按现有自定义组件风格实现。

## 阶段计划

### Phase 0：规格与模块边界对齐（已完成）

目标：明确通知模块的页面结构、状态、类型映射和模块边界。

- 核对 `docs/design/notifications/ui-spec.md`，确认包含头图、Tabs、列表、四态和底部导航。
- 明确通知只承接业务消息与跳转，不实现审核 / 举报 / 店铺 / 账号业务本身。
- 区分前端可实现能力与后端 / 推送能力。

验收：UI spec 覆盖完整结构、状态、类型映射和点击落点。

### Phase 1：静态结构与视觉骨架（已完成）

目标：具备可浏览的通知中心主界面。

- 建立 `/notifications` 到 `NotificationsClient` 的页面入口，私有组件集中在 `_components/`。
- 实现头图、Tabs、通知卡片、未读红点、时间和进入箭头。
- 按 spec 对齐移动端单列布局、安全区和底部留白。

验收：`/notifications` 首屏可见核心结构；360px-430px 无横向滚动或遮挡。

### Phase 2：状态、类型映射与交互闭环（已完成）

目标：四态完整，类型映射和点击落点正确。

- 覆盖 normal / loading / empty / error 和切 Tab 空态。
- 按 `type` 映射图标、Tab 归属、点击落点；`report_result` 不可点击。
- 点击卡片本地标记已读并跳转关联页面。
- 文案集中到 `appCopy.notificationsPage`。

验收：各状态可被手动验证；点击落点与 spec 一致；无硬编码中文。

### Phase 3：分类对齐后端 type（已完成）

目标：前端 Tab 与后端 `type`（1-互动 / 2-系统含审核）对齐。

- 将四 Tab 收敛为三 Tab：全部 / 系统（含审核）/ 互动。
- `TYPE_TAB` 中审核类（`voucher_audit` / `review_audit` / `shop_status`）改归 `system`。
- 同步 `appCopy.notificationsPage.tabs`、`NotificationsTabs`、`normalizeTabParam` 与 spec 文档。

验收：`pnpm run check:types`、`pnpm run lint` 通过；spec 文字与代码一致；旧 `?tab=audit` 链接回退到 `all`。

### Phase 4：真实接口 adapter 与字段对齐（待完成，依赖后端契约）

目标：用 `src/libs/api/notifications.ts` adapter 接入真实接口，页面层不直接拼接接口响应。

- 与后端确认列表响应 `data` 的完整结构（列表项字段、分页字段、是否含未读总数）。
- 对齐字段命名（`is_read` ↔ `read_status`）和 `id` 类型（`integer` ↔ 前端 string）。
- 确认每种 `type` 对应的细分类型字段和 `related_id` 语义，保证点击落点可拼接。
- adapter 完成蛇形 ↔ camelCase 映射、query 清洗和错误归一，复用现有 `/api/backend/...` 代理与请求客户端，不新建 HTTP 客户端。

验收：adapter 单元测试覆盖映射与错误归一；页面消费 adapter 返回值而非原始响应。

### Phase 5：未读总数、已读写入与分页（待完成，依赖后端契约）

目标：角标走真实未读总数，标记已读写回后端，列表支持分页。

- 接入真实未读总数源（独立接口或列表响应内 `unread_count` 字段），替换 mock 派生角标。
- 点击 / 批量已读调用 `PUT /api/v1/notifications/{id}` 与 `PUT /api/v1/notifications/batch`，失败回滚本地状态。
- 列表接入 `page` / `size` 分页；时间改为按 `created_at` 前端计算。
- 登录态拦截落地：未登录跳 `/login?redirect=/notifications`。

验收：角标数值来自真实未读源；已读写入失败有兜底；分页与时间渲染可验证。

### Phase 6：websocket 实时角标（待完成，依赖后端方案定稿）

目标：在后端实时方案定稿后，接线 websocket 驱动角标实时更新。

- 推荐后端推送**绝对未读数**或「有变化」事件 + 前端重新拉取未读数，不采用客户端盲目 +1（详见下方问题清单）。
- 前端封装连接、鉴权、重连和断线兜底；连接 / 重连后以 REST 未读数为基线。
- 角标数据源统一为「WS 推送值 ∪ REST 基线」，收口到 `NotificationsContext`。

验收：多端 / 多标签页未读数一致；断线重连后角标自愈；与 REST 基线对齐。

### Phase 7：移动 H5 验收（待完成）

目标：确认通知中心在真实移动端约束下可用。

- 检查 360px / 390px / 430px 视口、长标题 / 长正文截断、各状态。
- 检查底部导航不遮挡最后一张卡片，角标 0 / 1-99 / >99 显示规则。
- 检查 console 无关键运行时错误。

验收：保留截图或文字记录；关键路径无横向滚动、遮挡或运行时错误；观感符合 spec。

## 接口清单与格式参数

后端统一响应 envelope：`{ "code": 200, "message": "success", "data": {} }`。以下三个接口均需 `bearerAuth`（前端通过现有 `/api/backend/...` 代理携带会话凭证）。

### 1. `GET /api/v1/notifications` — 请求通知消息（列表）

- 鉴权：bearerAuth
- Query 参数：

  | 参数 | 位置 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- | --- |
  | `page` | query | integer | 是 | 页码，示例 `1` |
  | `size` | query | integer | 是 | 每页条数，示例 `10` |
  | `type` | query | integer | 否 | `1-互动` `2-系统`（系统含审核）；不传为全部 |

- 响应：`{ code, message, data }`，`data` 当前未定义结构（见问题清单 P1）。前端期望的列表项最少字段（待后端确认命名）：`id`、`type`（细分类型）、`title`、`content`、`related_id`、已读状态、`created_at`；以及分页 `total` / 未读总数（见 P2）。

### 2. `PUT /api/v1/notifications/{id}` — 设置单条通知已读状态

- 鉴权：bearerAuth
- Path 参数：`id`（integer，必填，示例 `5`）
- Request Body（`application/json`，必填）：

  ```json
  { "is_read": true }
  ```

  | 字段 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- |
  | `is_read` | boolean | 是 | 是否已读 |

- 响应示例：`{ "code": 200, "message": "成功" }`（`data` 可空）

### 3. `PUT /api/v1/notifications/batch` — 批量设置通知已读状态

- 鉴权：bearerAuth
- Request Body（`application/json`，必填）：

  ```json
  { "ids": [3, 4], "is_read": false }
  ```

  | 字段 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- |
  | `ids` | integer[] | 是 | 通知 id 列表 |
  | `is_read` | boolean | 是 | 目标已读状态 |

- 响应示例：`{ "code": 200, "message": "成功" }`（`data` 可空）

### 4.（提案）websocket 实时通知 — 后端待定

- 后端拟用 websocket 做实时传输，触发底部角标更新。
- 当前提案「推一条空消息让角标 +1」存在可靠性问题（见 P6），前端建议改为推送绝对未读数或「有变化」事件 + REST 重拉。
- 尚无服务端地址、鉴权方式、消息体格式定义，待后端给出后补充到本节。

## 待解决问题清单

| 编号 | 问题 | 影响 | 建议 |
| --- | --- | --- | --- |
| P1 | 列表接口响应 `data` 未定义结构（OAS 中为「任意类型」），无列表项字段、无分页 `total` | 前端无法生成类型、无法消费列表 | 后端补全 `data` 结构：列表项字段 + 分页字段 |
| P2 | 缺「未读总数」数据源；列表分页后单页算不出未读总数，当前角标靠全量 mock 派生 | 接真实分页后角标失效 | 新增 `GET unread_count` 接口，或在列表响应内带 `unread_count` 字段，作为角标基线与 WS 重连基线 |
| P3 | 字段命名不一致：写接口用 `is_read`，前端类型用 `read_status`；列表项已读字段名未知 | 映射易错 | 后端明确列表项已读字段名，前端 adapter 层统一映射 |
| P4 | `id` 类型不一致：写接口 `id` 为 integer，前端 mock 与路由用 string | 拼接 / 写入易错 | 确认 `id` 与 `related_id` 真实类型，adapter 统一处理 |
| P5 | 每种 `type` 的细分类型与 `related_id` 语义未确认；点击落点 `/review/{related_id}`、`/store/{related_id}` 依赖它 | 跳转可能错位 | 后端给出列表项细分 `type` 枚举与各类型 `related_id` 含义 |
| P6 | websocket 提案「空消息 + 客户端 +1」不可靠：漏消息无法自愈、多端 / 多标签页不一致、空消息无上下文 | 角标长期偏离真实值 | 改为推送**绝对未读数**（首选）或推「有变化」事件 + 前端调未读数接口；连接 / 重连后以 REST 未读数为基线 |
| P7 | 标记已读当前仅本地视觉切换，未调用真实 `PUT` 接口 | 已读状态不持久、跨端不同步 | Phase 5 接入单条 / 批量已读接口并处理失败回滚 |
| P8 | 时间当前用 mock 内置 `time_display` 文案，未按 `created_at` 计算 | 真实数据时间不准 | 接口接入后改为前端按 `created_at` 统一渲染 |
| P9 | 登录态拦截为 stub（`NotificationsClient` 中被注释） | 未登录可进入 | Phase 5 接入 `getSession()`，未登录跳 `/login?redirect=/notifications` |

## 执行记录（2026-05-27）

- 将通知分类从四 Tab（全部 / 系统 / 审核 / 互动）收敛为三 Tab（全部 / 系统含审核 / 互动），与后端 `type`（1-互动 / 2-系统）对齐：
  - `src/content/mock/notifications.ts`：`NotificationTab` 去掉 `'audit'`；`TYPE_TAB` 中 `voucher_audit` / `review_audit` / `shop_status` 改归 `system`；`normalizeTabParam` 去掉 `'audit'` 分支。
  - `src/content/copy.ts`：`notificationsPage.tabs` 删除 `audit`。
  - `src/app/(main)/notifications/_components/NotificationsTabs.tsx`：`TAB_KEYS` 与 `isValidTab` 去掉 `'audit'`。
  - `docs/design/notifications/ui-spec.md`：同步三分类描述、type→tab 映射、URL 参数、状态字段，并注明分态图为四分类时期所绘、待重绘。
- 质量门：`pnpm run check:types`、`pnpm run lint` 通过。
- 新建本阶段计划文档，汇总接口清单、格式参数与待解决问题。
