---
title: 通知模块 UI Spec 评审 (2026-05-19)
status: resolved
owner: frontend
scope: plans
updated: 2026-05-19
---

# 通知模块 UI Spec 评审 (2026-05-19)

> **状态更新（2026-05-19，回写后）**：本评审 P0 / P1 项已全部回写到 `docs/design/notifications/ui-spec.md`。Q1-Q5 的产品决策也同步落入 spec：
>
> - Q1：v1 复用 `src/libs/auth/session.ts` 的 `getSession()` 在客户端判断，未登录跳 `/login?redirect=/notifications`。
> - Q2：mock 通知约 12-16 条，按四个 tab 分布。
> - Q3：底部导航 `unreadCount` 从 mock 列表 `read_status === false` 派生，原 `NOTIFICATION_BADGE_COUNT = 2` 常量降级为联调期 fallback，迁入 mock 文件。
> - Q4：`report_result` v1 卡片**不可点击**、不渲染 `ChevronRight`，文案需自包含"已处理"结论；不沿用其他通知的 `/review/{related_id}` 路径以避免误导。
> - Q5：撤销，`MainBottomNav` 当前 `aria-label` 已是"主导航"，无需登记。
>
> `interaction_reply` 在 v1 落 `/review/{related_id}` 不做评论锚点定位；锚点定位作为 v1.1 的可选升级写入 spec Implementation Notes。
>
> 本文保留为评审快照供历史回溯，落地实现请以更新后的 spec 为准。

本文为 `notifications` 模块在落地实现前对 UI Spec 的一次性评审快照。评审依据为 `docs/design/notifications/ui-spec.md` 与 `docs/design/notifications/images/` 下的参考图，结合本仓库现有路由 / 文案 / 资源 / 底部导航代码事实。本评审仅审 spec 文档，不修改 spec 文件，也不动代码；后续修复以本文 Findings 列表为基线展开。

## 评审背景

- **Spec**：`docs/design/notifications/ui-spec.md`
- **设计图**：
  - `docs/design/notifications/images/mobile-notifications-normal.png`
  - `docs/design/notifications/images/mobile-notifications-loading.png`
  - `docs/design/notifications/images/mobile-notifications-empty.png`
  - `docs/design/notifications/images/mobile-notifications-error.png`
- **类型图标素材**：`docs/design/notifications/images/assets/notification-icon-{voucher-audit,review-audit,report-result,shop-status,account-status,interaction-reply}.svg`（注意 spec 中 `type` 字段用下划线，文件名用连字符）
- **顶部 / 空 / 错插画素材**：`public/assets/illustrations/notifications/notification-header-bg.webp`、`notification-empty-bell.webp`、`notification-error-bell.webp`
- **当前实现位置**：
  - `src/app/(main)/notifications/page.tsx`（仅渲染 `ComingSoonScreen`，占位）
  - `src/app/(main)/_components/MainBottomNav.tsx`（已实现底部入口，含未读角标常量 `NOTIFICATION_BADGE_COUNT = 2`）
  - `src/app/(main)/MainLayoutShell.tsx`（已挂载全局 `MainBottomNav`）
  - `src/content/copy.ts`（已含 `mainNav.notifications`、`mainNav.notificationsBadgeAriaLabel`，但 `comingSoon.notifications` 之外没有任何通知页正式文案 key）
- **依据规则**：`AGENTS.md`、`DESIGN.md`、`docs/design/README.md`、sibling 规格 `docs/design/search/ui-spec.md`、`docs/design/ranking/ui-spec.md`、`docs/design/mobile-home/ui-spec.md`

## 关键发现摘要

- Spec Screens 表 4 行参考图全部指向 `ready/shiyou-design/mockups/Notifications.png`，与 sibling 规范的"每个 screen 对应一张 `docs/design/<module>/images/*.png`"不一致；本模块 4 张分态图已存在但未被引用。
- 错误态文案在 YAML `states.error.description` 与 "Data And Copy → Empty/error/loading copy" 段两处不一致，前者为单行短语，后者为 title + description + retry 三段式。
- 类型图标的 6 个 SVG 仅存在于 `docs/design/notifications/images/assets/`，没有运行时位置，前端无法直接通过 `<img>` 或 `next/image` 引用；spec 也没有交付路径。
- 顶部"通知"标题与副标题"系统消息与互动提醒"在 Layout 段被要求由前端叠加，但没有进入 Data And Copy → Required fields，违反 `AGENTS.md` "中文 copy 必须集中管理"约束。Tabs 中文已经写在 Data And Copy 段，本项不涉及。
- 空 / 错状态在 `public/assets/illustrations/notifications/` 已经备好 `notification-empty-bell.webp`、`notification-error-bell.webp`，但 spec 只写"可用浅色铃铛插画或 `Bell` 图标"，没有显式引用，高概率被实现为 `lucide-react` 降级图标。
- spec 没有 `Implementation Notes` 节。`search` / `ranking` / `review-detail` / `store-detail` 这几份较新的复杂页面 spec 都已有；通知页复杂度更接近这一档，建议补"推荐实现方案"口径的 Implementation Notes，但不强制具体取值。
- 底部角标规则与现有 `MainBottomNav.tsx` 不兼容：spec 要求 `>99` 显示 `...`，代码当前只接受数字常量；建议保留 `notificationsBadgeAriaLabel(count: number)` 签名，函数内部分别格式化视觉文本（`...`）和 aria 文本（"99+ 条未读通知"）。

## Findings（必须改：spec 内自相矛盾或与代码事实不符）

### F1：Screens 表参考图全部错误

- **Spec**：`Screens` 表 4 行 `Reference image` 全部为 `ready/shiyou-design/mockups/Notifications.png`。
- **事实**：
  - `docs/design/notifications/images/` 下已有 `mobile-notifications-normal.png`、`mobile-notifications-loading.png`、`mobile-notifications-empty.png`、`mobile-notifications-error.png` 四张分态图。
  - `docs/design/search/ui-spec.md`、`docs/design/ranking/ui-spec.md` 都按 `docs/design/<module>/images/<screen>.png` 一一映射。
- **影响**：UI spec 评审与后续 task 拆分时无法逐态对照参考图，模块视觉来源不稳定，验收引用不清晰。
- **Action**：四行 `Reference image` 改为指向 `docs/design/notifications/images/mobile-notifications-{normal,loading,empty,error}.png`。如果 `ready/shiyou-design/mockups/Notifications.png` 仍要保留，放在 `Visual Reference` 段作为整体风格底稿。

### F2：错误态文案两处不一致

- **Spec**：
  - YAML `states.error.description`：列表区显示"通知加载失败，点一下重试"，提供"重试"按钮。
  - "Data And Copy → Empty/error/loading copy"：Error title 为"通知加载失败"、Error description 为"网络请求超时，请检查网络后重试"、Error action 为"重试"。
- **影响**：实现方两组文案都会被抄进 `appCopy.notificationsPage`，`description` 字段一旦不一致就需要返工；两段式标题 + 描述与单行短语不能共存。
- **Action**：YAML `states.error.description` 仅描述状态行为（如"列表区域显示错误标题、说明和重试按钮"），具体 title / description / action 文案统一以 Data And Copy 段为准。建议保留：
  - Error title：通知加载失败
  - Error description：网络请求超时，请检查网络后重试
  - Error action：重试

### F3：类型图标 SVG 没有运行时交付路径

- **Spec**：`Type mapping` 列出的素材路径形如 `images/assets/notification-icon-voucher-audit.svg`，`Materials And Icons` 段写"通知卡片左侧类型图标优先使用本地 SVG 素材"。
- **事实**：
  - 6 个 SVG 仅存在 `docs/design/notifications/images/assets/`，没有进入 `public/`。
  - 其他模块的运行时素材统一放在 `public/assets/illustrations/<module>/`（参考 `public/assets/illustrations/notifications/notification-header-bg.webp` 已落位）。
- **影响**：前端按 spec 路径写 `<img src="images/assets/...">` 或 `<img src="/assets/notifications/...">` 都会 404。
- **Action**：在 spec 里显式写出运行时交付路径（建议 `/assets/illustrations/notifications/icons/notification-icon-{type}.svg`），并在 `Implementation Notes` 中加一条"实现前需要把 6 个 SVG 复制到该路径"。或改为 React SVG 组件统一从 `src/components/ui/icons/notifications/` 导出，由 spec 写明哪种交付方式生效。

### F4：顶部"通知 / 系统消息与互动提醒"中文未进入 Data And Copy

- **Spec**：`Layout And Components → 顶部` 写"前端叠加 iOS 状态栏、标题'通知'和副标题'系统消息与互动提醒'"。
- **事实**：`Data And Copy → Required fields` 列表只列了通知数据字段（id / type / title / content / related_id / read_status / created_at），没有列入页面静态文案（标题、副标题）；`Empty/error/loading copy` 也没覆盖。Tabs 中文已经写在 `Data And Copy → Tabs` 段，不在本项问题范围。
- **影响**：违反 `AGENTS.md` "中文 copy 必须集中在 `src/content/copy.ts`"；后续 task 拆分时无 key 可挂，会出现散落硬编码。
- **Action**：补一节 `Static Copy`（或扩展 `Required fields`）至少列出：
  - 页面标题：通知
  - 页面副标题：系统消息与互动提醒
  - 通知卡片右侧"进入详情"图标 aria-label 模板：进入「{title}」详情
  - 空 / 错状态按钮的中文与 aria 文案（重试、刷新等）
- **Note**：顶部背景插画 `notification-header-bg.webp` 是纯装饰性背景（spec 已明确不含信息含义、不含内嵌文字），按可访问性约定使用 `aria-hidden="true"` 或空 `alt`，**不需要**强制进入 `appCopy.notificationsPage`。

### F5：缺 `Implementation Notes` 节

- **Spec**：通知 spec 没有 `Implementation Notes` 段。
- **事实**：`search` / `ranking` / `review-detail` / `store-detail` 这几份较新的复杂页面 spec 都已经有 `Implementation Notes` 段；只有 `mobile-home/ui-spec.md` 没有，但其页面结构和状态机相对简单。通知页有 4 个 tab、4 个状态、6 类通知和点击落点映射，复杂度更接近 search / ranking 而不是 mobile-home。
- **影响**：v1 落地决策都散落在 Layout 段或缺失，task 拆分时容易反复返工。
- **Action**：建议补充 `Implementation Notes`（推荐实现方案，不是 UI spec 的硬性要求），可覆盖以下方向：
  - 前端状态形状（如 `tab`、`status`、`items`、`unreadCount` 等）。
  - URL 参数与缺省策略（具体形如 `?tab=...` 仅作示例，最终由前端按需收敛）。
  - 数据来源：v1 阶段使用 `src/content/mock/notifications.ts` 的 mock 数据；字段命名与 spec Required fields 对齐。
  - "标记已读"语义：v1 仅做本地视觉切换，后端真正的"标记已读" API 不在本仓范围。
  - 列表分页 / 下拉刷新策略（v1 是否引入无限滚动）。
  - 底部角标渲染规则（与 F8 联动）。
  - 上述具体取值（条数上限、保留上次值、不重发请求等）属于实现策略，由实现方决定，spec 只需写明意图。

### F6：未登录处理方式没说清是 server-side 还是 client-side

- **Spec**：`Permissions` 段写"未登录访问时跳转登录页，登录成功后返回通知中心"，没有说明实现方式。
- **事实**：
  - `AGENTS.md` 明确"This repository does not implement server-side authorization checks"。
  - 仓库已经有 `src/libs/auth/session.ts`，导出 `getSession` / `setSession` / `clearSession` / `restoreSession`，使用内存 session 保存短期 `AccessToken`，并通过后端 refresh-token Cookie 恢复会话。虽然没有抽出 `useSession` / `useCurrentUser` hook，但鉴权读取入口已存在。
- **影响**：实现侧若误在 RSC 里抛 401 / `notFound()`，会破坏 Next.js 静态路由产物，且与仓库范围冲突。
- **Action**：在 `Implementation Notes` 写明：
  - 通知页采用客户端跳转 `/login?redirect=/notifications`，不在 RSC 层做鉴权拦截。
  - v1 直接复用 `src/libs/auth/session.ts` 的 `getSession()` 在客户端判断；首次渲染若返回 null 则跳转登录页，登录成功后通过 `redirect` 参数回流。
  - 真实鉴权（httpOnly cookie / Bearer）接入后，再由统一会话 hook 替换 `getSession()` 调用，本页面不需要再改逻辑。
  - 需要登录的子动作（点赞、回复评价等）由目标详情页处理，与本页无关。

### F7：每条通知的"点击落点"没列出

- **Spec**：`Interactions → Primary flow` 只写"进入关联评价、店铺、举报处理结果或账号状态说明"。
- **影响**：6 类通知 → 哪个路由没有 1:1 映射，task 拆分时需要再决策一次。
- **Action**：补一张映射表，建议方向（最终落点属于产品行为决策，spec 应明确每一类，必要时与产品再确认）：

  | type | 建议点击落点 | 说明 |
  | --- | --- | --- |
  | `voucher_audit` | `/review/{related_id}` | 进入对应评价；如评价已下架展示评价不可访问空态 |
  | `review_audit` | `/review/{related_id}` | 同上；二次审核被拒 / 下架由详情页空态展示 |
  | `report_result` | 待产品确认 | 原 spec 写"举报处理结果"但没列出页面；候选项有：进入对应评价 `/review/{related_id}`、进入举报处理结果说明页（v1 暂未实现）、本页内 toast。需要产品确认后写定，不在本评审强制 |
  | `shop_status` | `/store/{related_id}` | 进入对应店铺；待确认状态由店铺页空态处理 |
  | `account_status` | `/profile/settings` | v1 暂未实现具体设置页时回退到 `/profile`，并展示 `comingSoon.profile` |
  | `interaction_reply` | `/review/{related_id}` | v1 仅跳到帖子，不滚动定位到具体评论 |

### F8：底部角标规则与现有代码不兼容

- **Spec**：`Layout And Components → 底部导航` 要求"未读数 `0` 不显示，`1-99` 显示数字，`>99` 显示省略号 `...`"。
- **事实**：
  - `src/app/(main)/_components/MainBottomNav.tsx` 第 33 行 `const NOTIFICATION_BADGE_COUNT = 2;` 为常量，且角标内容是 `{NOTIFICATION_BADGE_COUNT}` 直出数字。
  - `appCopy.mainNav.notificationsBadgeAriaLabel(count: number)` 输出"{count} 条未读通知"，`count = "..."` 不可达，且 `>99` 状态没有可访问名称。
- **影响**：spec 落地需要同时改三处，且没在 spec 里说清角标的"display 文案"与"aria 文案"如何派生。
- **Action**：在 `Implementation Notes` 里补：
  - 角标显示文案规则：`unread === 0` 不渲染；`1 ≤ unread ≤ 99` 渲染数字；`unread > 99` 渲染 `...`（视觉文本）。
  - 角标可访问名称规则：仍由 `notificationsBadgeAriaLabel(count: number)` 接收真实 number，函数内部按 `count > 99` 输出"99+ 条未读通知"，按 `1 ≤ count ≤ 99` 输出"{count} 条未读通知"；视觉显示与 aria 文案在同一函数里分别格式化，不需要把 `"99+"` 透传到类型签名。
  - `MainBottomNav.tsx` 改为接收 `unreadCount: number` props（或读全局未读 hook），常量 `NOTIFICATION_BADGE_COUNT = 2` 仅作为 mock fallback，迁移到 `src/content/mock/notifications.ts`。

## Risks（建议复查）

- **R1**：spec 中 6 类 `type` 的 tab 归属有歧义。`report_result` 在 `Type mapping` 里被归为"系统"，但举报通常是用户主动行为，常被理解为"互动"。建议在 spec 显式写明"系统 / 审核 / 互动"三个 tab 的产品定义（系统 = 平台主动下发；审核 = 涉及审核流程；互动 = 由其他用户行为触发），并标注每个 type 的 tab 归属来源是产品定义而非用户直觉。
- **R2**：spec `Materials And Icons` 段提到"`lucide-react` 的 `CheckCircle`、`ShieldAlert`、`Flag`、`Store`、`Bell`、`MessageCircle` 作为降级占位"，但没有把每类降级图标 1:1 写明。建议补一张 `type → SVG 主素材 → lucide 降级` 的映射表。
- **R3**：未读红点的位置描述为"未读红点放在卡片左边缘内侧"，与图标圆形底徽章会发生视觉冲突。是否在图标徽章右上角放红点（参考微信 / 微博 / 小红书），还是按 spec 放在卡片左边缘内侧，建议在 spec 里给出像素位置或与参考图标注一致的截图。
- **R4**：spec 没有说明 mock 数据里"昨天 / 4 月 10 日 / 18 分钟前"等相对时间的渲染口径，是前端按 `created_at` 计算（需要时间库），还是 mock 文件里直出展示文案。建议在 `Implementation Notes` 写明 v1 选其一。
- **R5**：spec 未提"页面级 PageView 埋点"。其他模块也都没写，但若后续 v1.1 需要观察通知点击率，没有埋点点位约定会比较被动。本评审仅标记，不强制。

## 待你确认（影响后续 tasks 拆分）

- **Q1：登录态读取入口**：仓库已有 `src/libs/auth/session.ts` 暴露 `getSession()` / `setSession()` / `clearSession()` / `restoreSession()`，使用内存 session + refresh-token Cookie 恢复会话。建议 v1 通知页复用统一 session helper 在客户端判断登录态，未登录则跳 `/login?redirect=/notifications`；后续如抽出 `useSession` / `useCurrentUser`，再由统一 hook 替换直接调用。需要确认是否按这个方向写进 spec 的 `Implementation Notes`。
- **Q2：mock 数据规模**：spec 给了 5 条示例。是按这 5 条静态渲染（4 个 tab 分布偏少），还是按每个 tab 至少 2-3 条造一份更完整的 mock（约 12-16 条）？
- **Q3：角标数据源**：v1 是从前端 mock 通知列表派生 `unreadCount`（推荐，可联调 spec），还是先硬编码 `2`（保持现有 `MainBottomNav` 的常量做法，等真接口接入再改）？
- **Q4：`report_result` 点击落点**：F7 已标为待产品确认，需要产品在"进入关联评价"、"独立的举报处理结果说明页"、"本页内 toast 反馈"三者中选一。
- **Q5：底部主导航 `aria-label="主导航"` 仍是占位**，是否在通知模块顺带把 `MainBottomNav.tsx` 的 nav landmark 命名再核一次（不一定需要改，仅在 spec 里登记）。

## Aligned（spec 与现状一致，不动）

- 4 个状态（normal / loading / empty / error）规格齐全，且与 sibling 规格的 4 态范式一致。
- 6 类 `type` 与 4 个 tab（全部 / 系统 / 审核 / 互动）映射清晰，SVG 素材统一为 96×96、`viewBox="0 0 96 96"`、圆形浅色底徽章、渲染 48px。
- 顶部插画素材 `/assets/illustrations/notifications/notification-header-bg.webp` 已经落位 `public/assets/illustrations/notifications/`，可直接被前端引用。
- spec 隐私边界明确（不展示后台审核材料、凭证图、手机号、举报证据等），与 `AGENTS.md` 仓库范围一致。
- 底部安全区与"最后一张通知卡片到底部导航之间保留滚动缓冲"已写入 spec，与 `mobile-home` 现状一致。
- 不引入"全部已读 / 删除通知 / 短信推送 / App 推送 / 榜单刷新通知 / 热度排行榜更新通知"，与产品 v1 范围一致。

## Out of scope（标记，不审）

- 通知服务端推送策略、消息队列、读写状态持久化（后端）。
- 真实"标记已读" API、跨设备已读同步（后端）。
- 短信推送、App 推送、Web Push、订阅模板（后端 / 运营）。
- 通知数据真实生成（账号封禁、举报判定、店铺审核）所需的后台流程。
- 跨语言文案、桌面三栏布局（不在仓库范围）。
- 评论 / 评价点赞等非通知页本身的互动落点页面（由各自详情页负责）。

## Skipped

- 未在浏览器中渲染通知页静态实现（当前仅占位 `ComingSoonScreen`），无截图对比。
- SVG 素材的实际视觉风格、圆形浅色底徽章颜色与设计图的色板一致性未做像素级比对。
- 顶部插画的安全区裁剪在小屏（360px）下是否覆盖到 tab 区，仅按 spec 文字推断，未做尺寸验证。

## 建议优先级

### P0：阻塞 spec 落地
1. 修复 Screens 表 4 行参考图，逐态指向 `docs/design/notifications/images/`。
2. 统一错误态文案（YAML `states.error.description` 描述行为，Data And Copy 段提供 title + description + action 三段式）。
3. 写明类型图标 SVG 的运行时交付路径，避免实现侧 404。
4. 把页面标题、副标题、卡片 aria-label 模板、空 / 错状态按钮文案纳入 Data And Copy（顶部装饰背景插画走 `aria-hidden`，不进入 copy）。

### P1：spec 主体内容缺失（推荐补强，非硬性）
1. 补 `Implementation Notes` 节（推荐实现方案口径），覆盖前端状态形状、未登录跳转方式、列表分页与下拉刷新策略、底部角标渲染规则等方向，具体取值由实现方决定。
2. 补"通知 type → 点击落点"映射表；`report_result` 待产品确认。
3. 显式引用 `notification-empty-bell.webp`、`notification-error-bell.webp` 作为空 / 错状态插画。

### P2：spec 完整度与一致性
1. 三个 tab 的产品定义与 6 类 type 的归属来源在 spec 中写明（Risks R1）。
2. 补"type → SVG 主素材 → lucide 降级"1:1 映射表（Risks R2）。
3. 在参考图上标注未读红点位置，避免与图标徽章冲突（Risks R3）。
4. 在 `Implementation Notes` 中明确相对时间渲染口径（Risks R4）。

### 附带（不属本模块但顺带暴露）
1. `MainBottomNav.tsx` 的 `NOTIFICATION_BADGE_COUNT = 2` 常量需要随通知模块一起改造为接收 props 或读 mock 列表派生。
2. `notificationsBadgeAriaLabel(count: number)` 的实现需要扩展 `>99` 分支输出"99+ 条未读通知"；类型签名保持 `number`，不引入字面量类型。

## Assumptions

- "plan 文件夹"按仓库现有结构解释为 `docs/plans/`。
- 本报告只记录通知模块 UI Spec 评审结果，不直接修改 `docs/design/notifications/ui-spec.md`，也不动 `src/`。
- 评审基于本次会话已读取的 spec 文档、sibling 规格、`AGENTS.md`、`DESIGN.md`、`docs/design/README.md` 与当前 `MainBottomNav.tsx` / `MainLayoutShell.tsx` / `notifications/page.tsx` / `copy.ts` 代码事实；其他未列出的代码改动假定按现状理解。
