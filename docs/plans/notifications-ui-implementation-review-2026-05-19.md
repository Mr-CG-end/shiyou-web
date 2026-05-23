---
title: 通知模块实现审查 (2026-05-19)
status: resolved
owner: frontend
scope: plans
updated: 2026-05-19
---

# 通知模块实现审查 (2026-05-19)

> **状态更新（2026-05-19，回写后）**：除 P0-1 外，本审查的 P1 / P2 / Nit 项已全部落地修复，并补充修复了一处视觉问题（标题居中压在插画上 + tabs 卡片与背景图无视觉分隔）。
>
> - P0-1 auth gate：按用户要求**暂留**，等真实登录态接入后再启用，代码注释已标记 TODO。
> - P1-1 badge 实时同步：新增 [_notifications/NotificationsContext.tsx](../../src/app/(main)/_notifications/NotificationsContext.tsx)，items 状态共享给 MainLayoutShell（badge）和 NotificationsClient（列表）。已用 chrome-devtools 验证：点击未读卡片后 badge 从 7→6。
> - P1-2 tab 空态文案：[NotificationsEmpty.tsx](../../src/app/(main)/notifications/_components/NotificationsEmpty.tsx) 新增 `variant="tab"`，文案走 [copy.ts](../../src/content/copy.ts) `notificationsPage.states.tabEmpty`。
> - P1-3 noti-013 `related_id`：改为 `review-malatang-013`。
> - P2-1 retry timer cleanup：用 `useRef` 存储 timer，unmount 时 `clearTimeout`。
> - P2-6 骨架阴影：补 `shadow-sy-sm`。
> - **额外修复**：[NotificationsHeader.tsx](../../src/app/(main)/notifications/_components/NotificationsHeader.tsx) 标题从居中改为左上角 `items-start px-5 pt-6`；[NotificationsTabs.tsx](../../src/app/(main)/notifications/_components/NotificationsTabs.tsx) `-mt-4`→`-mt-6` + `shadow-sy-sm`→`shadow-sy-md` + `relative z-10`，白卡明确浮在 header 边缘。
> - Nit：孤立导出 `NOTIFICATIONS_BADGE_FALLBACK` 移除、`TYPE_TAB` 转为模块私有；冗余 `'use client'` 从 `NotificationsHeader / NotificationsEmpty / NotificationsSkeleton / NotificationTypeIcon` 清除。
>
> Q1-Q5 决策中 Q3（unreadCount 派生于 read 状态）由原"部分落地"升级为完全落地；Q1 仍处暂留状态。本文保留为审查快照供历史回溯，落地实现以代码与 commit `088ad94 feat(通知): 实现通知模块` 为准。

## 审查背景

- **Spec 路径**：[docs/design/notifications/ui-spec.md](../design/notifications/ui-spec.md)（已回写 P0/P1 与 Q1-Q5 决策后的版本）
- **设计图路径**：`docs/design/notifications/images/mobile-notifications-{normal,loading,empty,error}.png`
- **实现路径**：[src/app/(main)/notifications/](../../src/app/(main)/notifications/) + [src/content/mock/notifications.ts](../../src/content/mock/notifications.ts) + [src/content/copy.ts](../../src/content/copy.ts) + [src/app/(main)/_components/MainBottomNav.tsx](../../src/app/(main)/_components/MainBottomNav.tsx)
- **与 spec 评审快照的关系**：[docs/plans/notifications-spec-review-2026-05-19.md](./notifications-spec-review-2026-05-19.md) 是 v1 落地前对 spec 本身的评审快照（status: resolved），本文件为实现已落地后对实现的审查，两份并存。

---

## Findings

### P0（阻断）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P0-1 | [NotificationsClient.tsx:31-37](../../src/app/(main)/notifications/NotificationsClient.tsx#L31-L37) | Auth gate 被完全注释掉，`setIsAuthChecked(true)` 无条件执行，未登录用户可直接访问通知页 | Q1 决策：未登录时应跳转 `/login?redirect=/notifications`；spec 明确"本页面不在 RSC 层做鉴权拦截"，但 client-side `getSession()` 检查是必须的 | 任何人都能看到 mock 通知，登录门槛消失 | 取消注释 `getSession()` 判断块；当 `getSession() === null` 时调用 `router.replace('/login?redirect=/notifications')` 并提前 return，不调用 `setIsAuthChecked(true)` |

### P1（需修复后再放行）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P1-1 | [MainLayoutShell.tsx:11](../../src/app/(main)/MainLayoutShell.tsx#L11) | `unreadCount` 直接从静态常量 `MOCK_NOTIFICATIONS` 派生，不感知用户在通知页点击后的本地 `read_status` 状态变化 | Q3 决策：unreadCount 应来自运行时 items 列表（`items.filter(n => !n.read_status).length`），`NOTIFICATIONS_BADGE_FALLBACK` 仅作 fallback | 用户在通知页点击卡片后，底部导航 badge 数字不减，视觉与本地 read 状态不同步 | 将 `MOCK_NOTIFICATIONS` 派生的 `unreadCount` 改为通过全局 store / context 从 `NotificationsClient` 持有的最新 items 列出未读数；或通过简单的 module-level reactive store 在 `NotificationsClient.handleCardClick` 时更新 |
| P1-2 | [NotificationsList.tsx:27](../../src/app/(main)/notifications/_components/NotificationsList.tsx#L27) | `status === 'empty' \|\| items.length === 0` 将"tab 切换后该 tab 无数据"与"真正没有任何通知"合并处理，两种情况显示相同空态文案 | 当 tab 过滤结果为空、但其他 tab 有数据时，辅助文案"审核结果、账号状态和互动提醒会出现在这里"与场景不符；spec 规定该描述是全局无通知时的提示 | 用户在"互动"tab 无互动通知时，看到的说明文案与实际情况不匹配，可能误导 | 区分 `status === 'empty'`（全局无通知）与 `status === 'normal' && items.length === 0`（当前 tab 无通知）两种情况，后者显示不同辅助文案，如"当前分类暂无通知" |
| P1-3 | [mock/notifications.ts:153-287](../../src/content/mock/notifications.ts#L153-L287) | mock 数据共 13 条（noti-001 至 noti-013），符合 12-16 范围；但 **noti-013（interaction_reply）的 `related_id` 为 `review-retao-001`**，与 noti-010 重复，点击后路由相同，测试时难以区分 | 各 tab 的 `related_id` 应尽量唯一，避免多张卡片点击跳同一 URL | 测试覆盖不完整 | 为 noti-013 指定独立的 `related_id`，如 `review-campus-013` |

### P2（应审查）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P2-1 | [NotificationsClient.tsx:72-77](../../src/app/(main)/notifications/NotificationsClient.tsx#L72-L77) | `handleRetry` 使用裸 `setTimeout` 而不清除 timer，且组件 unmount 时不会 cleanup | 与初始 load 的 `useEffect` 不一致（初始有 cleanup），retry 路径可能在已卸载组件上 setState | 低频触发，但属于 React 警告隐患 | 把 `handleRetry` 的 setTimeout 也用 ref 存储并在 unmount 时 clearTimeout，或改为 `useEffect` 响应 `status === 'loading'` 变化 |
| P2-2 | [NotificationsHeader.tsx:17-18](../../src/app/(main)/notifications/_components/NotificationsHeader.tsx#L17-L18) | `<Image width={780} height={352}` — 宽度 780 与实际背景图实际尺寸的关系未经确认；`h-44`（176px）是硬编码高度，在更窄屏（360px）上背景图等比后视觉高度可能与 spec 插画区域不一致 | spec 要求"顶部插画等比缩放"；用 `aspect-ratio` 或 `object-cover` + 固定高度均可，但应确保图片不被过度裁切 | 360px 屏宽时插画人物可能被截断 | 核实 webp 实际尺寸，将 `width` / `height` 改为实际值，或保留 `object-cover` 并增加 `sizes` 属性 |
| P2-3 | [NotificationCard.tsx:26](../../src/app/(main)/notifications/_components/NotificationCard.tsx#L26) | 未读红点 `className="absolute top-1/2 left-2 size-2 -translate-y-1/2 rounded-full bg-sy-primary"` — `left-2`（8px）与父容器 `p-4`（16px padding）组合下，红点实际在卡片内侧 padding 区，间距略小 | spec 示意图中红点在最左侧内边缘，且不与类型图标重叠 | 视觉细节偏差 | 对照设计图确认 offset；若设计要求红点在 `left-3`（12px）处则调整 |
| P2-4 | [NotificationTypeIcon.tsx:14](../../src/app/(main)/notifications/_components/NotificationTypeIcon.tsx#L14) | `unoptimized` 属性关闭了 Next.js Image 优化，SVG 直接以原始文件大小传输 | 对于本地 SVG，`unoptimized` 是可接受做法（SVG 不需要 raster 优化），但应确认项目统一规范 | 若 SVG 文件较大（含内嵌路径），首屏多个图标同时加载可能影响 LCP | 可改为直接 `<img>` 或 inline SVG；若保留 Next.js `<Image>`，确认与项目其他 SVG 用法一致 |
| P2-5 | [NotificationsClient.tsx:37](../../src/app/(main)/notifications/NotificationsClient.tsx#L37) | `useEffect(依赖 [router])` 仅依赖 `router`（Next.js stable ref，不会变化），auth check 实际只跑一次 | 可接受，但 `eslint-plugin-react-hooks` 可能对 `router` 产生 warning | 低影响 | 改为 `useEffect(() => { ... }, [])` 并在注释里说明 `router` 是 stable ref |
| P2-6 | [NotificationsSkeleton.tsx:7](../../src/app/(main)/notifications/_components/NotificationsSkeleton.tsx#L7) | 骨架卡片无 `shadow-sy-sm`（只有 `bg-sy-bg-card` 无阴影） | 设计图骨架有轻投影 | 视觉一致性 | 在骨架卡片容器上增加 `shadow-sy-sm` |

### Nit（无功能影响，可选改进）

| # | 位置 | 现状 | 期望 |
|---|------|------|------|
| Nit-1 | [mock/notifications.ts:294](../../src/content/mock/notifications.ts#L294) | `NOTIFICATIONS_BADGE_FALLBACK = 2` 已导出但未被任何文件 import | 孤立导出，会触发 `knip` 检查；若不再需要可移除 |
| Nit-2 | [NotificationsEmpty.tsx:1](../../src/app/(main)/notifications/_components/NotificationsEmpty.tsx#L1) | 文件开头 `'use client'` —— `NotificationsEmpty` 是纯展示组件，无 hooks/事件 | 可移除 `'use client'`，减少 client bundle |
| Nit-3 | [NotificationsHeader.tsx:1](../../src/app/(main)/notifications/_components/NotificationsHeader.tsx#L1) | `'use client'` 标注，但 `NotificationsHeader` 无 hooks/事件，纯展示 | 可移除 `'use client'` 使其作为 Server Component 渲染 |

---

## Q1-Q5 决策落地核验

| 决策 | 描述 | 落地状态 | 说明 |
|------|------|---------|------|
| **Q1** 未登录跳 `/login?redirect=/notifications` | 未登录时 client-side 检测并跳转 | **未落地 (P0)** | `getSession()` 调用被完整注释，`setIsAuthChecked(true)` 无条件执行。`NotificationsClient.tsx:31-37` |
| **Q2** mock 通知 12-16 条 | `MOCK_NOTIFICATIONS` 总量 | **已落地** | 共 13 条（noti-001 至 noti-013），符合范围；四个 tab 均有分布 |
| **Q3** unreadCount 从 mock `read_status === false` 派生 | `items.filter(n => !n.read_status).length` | **部分落地** | `getUnreadCount()` 函数存在且正确；`MainLayoutShell` 调用 `getUnreadCount(MOCK_NOTIFICATIONS)` 计算初始值（7 条未读，a11y 树显示"7 条未读通知"正确）；但 `NotificationsClient` 内点击卡片后本地 read 状态变化不会回流到 `MainLayoutShell`，badge 不会随点击减少（见 P1-1） |
| **Q4** `report_result` 卡片不可点击、不渲染 `ChevronRight` | `isClickableType('report_result') === false` | **已落地** | `isClickableType` 返回 `false`，卡片渲染为 `<div>` 而非 `<button>`，`ChevronRight` 不渲染；a11y 树中两张举报卡片正确显示为 `StaticText` 而非 `button` |
| **Q5**（隐含）`interaction_reply` 跳 `/review/{related_id}` | `getNotificationHref` 映射 | **已落地** | `getNotificationHref` switch 正确映射所有六种类型；`shop_status → /store/{id}`、`account_status → /profile/settings`、`voucher_audit / review_audit / interaction_reply → /review/{id}`；`report_result → null`（不跳转） |

---

## 视觉对照

Dev server 可访问（`http://localhost:3000`），已使用 Chrome DevTools MCP 在 390×844 iPhone 视口截图并对照 `mobile-notifications-normal.png`。

**已确认一致项：**

- 顶部 `notification-header-bg.webp` 校园插画正确渲染，叠加"通知"标题和副标题
- 四个 tab 正确渲染（全部/系统/审核/互动）
- 通知卡片白色圆角 + 轻阴影，类型图标 SVG 正确展示，时间显示正确
- `report_result` 卡片无 `ChevronRight`，底部导航 badge 显示 7（对应 7 条未读）

**观察到的视觉偏差（均为 P2/Nit 级，非阻断）：**

1. **Tab 选中样式**：设计图显示"全部"为粉色填充胶囊按钮；实现使用 antd-mobile `<Tabs>` 默认下划线选中态（粉色下划线），未定制为胶囊样式。spec 原文与实现不符，但整体风格一致。
2. **Header 高度**：实现 `h-44`（176px），tabs 浮层叠于头图之上通过 `-mt-4` 实现，效果接近但头图略高于设计稿。
3. **未读红点位置**：实现中红点在卡片最左内侧（`left-2`），与设计图中红点位置基本吻合，差异在 ±4px 内，可接受。
4. **骨架屏阴影**：实现骨架卡片无 `shadow-sy-sm`；设计图骨架有轻投影。

---

## 总结

- **P0**：1 条（auth gate 未激活，未登录用户可直接访问通知页）
- **P1**：3 条（badge 不实时更新、tab 空态文案不区分语境、mock `related_id` 重复）
- **P2**：6 条（retry cleanup、图片尺寸、红点偏移、SVG 优化、useEffect deps、骨架屏阴影）
- **Nit**：3 条（孤立导出、冗余 `use client`）

**结论：需修复后再放行。**

P0-1（auth gate 被注释）是阻断项——通知中心是登录态专属功能，当前任何访客均可访问 mock 数据。P1-1（badge 不更新）和 P1-2（tab 空态文案歧义）属于功能正确性问题，应在同一 PR 内修复。P1-3（`related_id` 重复）影响测试完整性，建议一并处理。P2 和 Nit 可在后续迭代处理。
