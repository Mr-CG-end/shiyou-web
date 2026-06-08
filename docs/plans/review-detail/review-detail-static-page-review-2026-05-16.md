---
title: 评价详情页静态页面审查报告 (2026-05-16)
status: resolved
owner: frontend
scope: plans
updated: 2026-05-18
---

# 评价详情页静态页面审查报告 (2026-05-16)

本文记录 `review-detail` 模块当前静态页面实现的一次代码审查。审查范围包括 `/review/[id]` 路由、详情页客户端组件、底部互动栏、评论区、mock 数据、集中中文文案和主布局底部导航关系。

## 实现状态复核 (2026-05-18)

**总体结论**：本报告列出的 P0、P1、P2 修复项已在当前代码中落地。以下 Findings 保留为历史审查记录，当前状态标记为已解决。

| 原问题 | 当前状态 | 复核依据 |
| --- | --- | --- |
| 底部导航与详情页互动栏重叠 | 已解决 | `MainLayoutShell` 已在 `/review/*` 隐藏全局底部导航；`BottomActionBar` 已约束为 `fixed inset-x-0 bottom-0 mx-auto max-w-md`；详情主体已预留底部安全区。 |
| 动态路由未按 `id` 加载数据 | 已解决 | `/review/[id]` 已调用 `getMockReviewDetailById(id)`；未知 id 默认进入 `empty` 状态。 |
| 图片引用无效 | 已解决 | 详情 mock 与空/错态插画已改用 `public/assets` 中存在的 `.webp` 资源；旧无效路径仅保留在本报告历史记录中。 |
| 互动与权限状态缺失 | 已解决 | 已建模 `viewerRole` 与 `interactionState`，并支持游客登录引导、普通用户举报、作者删除、点赞/踩互斥与本地计数变化。 |
| 评论/回复区仍是静态展示 | 已解决 | 已支持评论排序、评论/回复 composer、1-200 字校验、评论/回复点赞、二级回复展示与展开/收起。 |
| 状态覆盖不足 | 已解决 | 已支持 `status=normal/loading/empty/error` 与 `sheet=login/report/delete` 的本地可触达静态状态。 |
| 文案管理不一致 | 已解决 | 详情页可见中文、Toast、空/错态、alt 与 aria 文案已收敛到 `appCopy.reviewDetailPage`。 |
| 可访问性问题 | 已解决 | 店铺入口已改为语义化 `Link`；分享、更多、点赞、踩、评论、回复等交互控件已补充中文可访问名称。 |

本次复核基于静态代码检查，未重新进行移动端浏览器截图验收；若后续继续调整 UI，仍建议按本文 Follow-up Test Plan 复验一次。

## 审查背景

- **实现位置**：
  - `src/app/(main)/review/[id]/page.tsx`
  - `src/app/(main)/review/[id]/_components/`
  - `src/content/mock/review-detail.ts`
- **设计依据**：`docs/design/review-detail/ui-spec.md`
- **产品依据**：`docs/product/requirements.md`、`docs/product/frontend-scope.md`
- **验证结果**：
  - `pnpm.cmd run check:types`：通过
  - `pnpm.cmd run lint`：通过，但有 1 条 a11y warning

## Findings

### [BLOCKING] 底部导航与详情页互动栏重叠

- **Code**：`src/app/(main)/layout.tsx:9` 固定渲染全局 `MainBottomNav`；`src/app/(main)/review/[id]/_components/BottomActionBar.tsx:12` 又固定渲染详情页互动栏。
- **Impact**：两个底部固定区域同时出现，且详情页互动栏 `z-50` 覆盖全局导航 `z-40`，移动端底部核心操作区发生重叠，用户无法稳定使用底部导航或详情互动。
- **Action**：为 `(main)` 增加路径感知的客户端壳组件，在 `/review/*` 隐藏全局 `MainBottomNav`，并取消主布局为全局底部导航预留的 `96px` padding。
- **Action**：将详情页 `BottomActionBar` 约束为 `fixed inset-x-0 bottom-0 mx-auto max-w-md`，避免桌面宽屏下横跨全屏。
- **Action**：详情页主体只为自己的互动栏预留底部空间，例如 `pb-[calc(72px+env(safe-area-inset-bottom))]`，确保最后一条评论不被遮挡。

### [MAJOR] 动态路由未按 `id` 加载数据

- **Code**：`src/app/(main)/review/[id]/page.tsx:8` 对所有详情页都传同一份 `MOCK_REVIEW_DETAIL`。
- **Impact**：`reviewId` 未参与数据选择，首页、榜单、我的评价、我的点赞等入口进入详情后都会显示同一条评价；`/review/unknown` 也不会进入不可用状态。
- **Action**：将 mock 从单对象升级为按 `reviewId` 查找的详情集合，找不到时进入不可访问空态。

### [MAJOR] 图片引用无效，详情页会出现 404 或占位

- **Code**：`src/content/mock/review-detail.ts:63` 引用 `/assets/mock/mobile-home/stores/store-noodle.jpg`，但 `public/assets/mock/mobile-home/stores/` 下没有该文件。
- **Code**：`src/content/mock/review-detail.ts:83-85` 引用 `food-tomato-beef1.jpg`、`food-drinks.jpg`、`food-tomato-beef2.jpg`，但实际可用食物图为 `food-tomato-beef-rice.webp`、`drink-iced-plum.webp`、`food-glazed-fried-chicken.webp`、`food-korean-fried-chicken.webp`。
- **Code**：`src/content/mock/review-detail.ts:75,105,148` 引用的 `avatar-review-brownbear.webp`、`avatar-review-browngirl.webp`、`avatar-me-longhair.webp` 不存在；实际头像资源只有 `avatar-author-boy.webp`、`avatar-author-girl.webp`、`avatar-review-beigebob.webp`、`avatar-review-bluehair.webp`、`avatar-review-longdark.webp`。
- **Code**：`src/app/(main)/review/[id]/_components/ErrorState.tsx:15` 引用 `/assets/illustrations/search/empty-search.svg`，但实际 search 插画为 `search-empty.webp`、`search-error.webp`、`search-suggestions.webp`。
- **Impact**：店铺封面、评价配图、作者头像和空态插画可能加载失败，静态详情页视觉验收会被大量破图/占位干扰。
- **Action**：将所有 mock 图片路径改为 `public/assets` 中真实存在的 `.webp` 资源；错误/空态根据状态分别使用 `search-empty.webp` 或 `search-error.webp`。

### [MAJOR] 互动与权限状态缺失

- **Code**：`ReviewDetailClient.tsx` 中更多菜单固定展示举报和删除；`BottomActionBar.tsx` 仅展示静态点赞、踩、评论入口。
- **Impact**：游客、普通用户、评价作者没有角色区分；点赞/踩互斥、取消点赞、取消踩、登录引导、作者删除和举报入口都无法按 spec 验收。
- **Action**：补齐 `viewerRole: "guest" | "user" | "owner"` 与 `interactionState: "none" | "liked" | "disliked"`，并按角色控制更多菜单和互动流转。

### [MAJOR] 评论/回复区仍是静态展示

- **Code**：`CommentsSection.tsx` 只渲染评论树，没有回复按钮、输入态、排序切换、展开回复和点赞状态。
- **Impact**：无法满足一级评论、二级回复、回复输入、评论/回复点赞、展开回复等核心互动验收。
- **Action**：补齐评论排序状态、回复态 composer、1-200 字校验、评论/回复点赞状态，以及二级回复最多两层的展示约束。

### [MAJOR] 状态覆盖不足

- **Code**：当前页面只有 normal 和本地删除后的 `ErrorState type="deleted"`；`ErrorState type="error"` 没有实际触达路径。
- **Impact**：loading、not_found/empty、error、guest login、report sheet、owner delete 等静态状态无法被本地验证。
- **Action**：显式建模 `status: "normal" | "loading" | "empty" | "error"`，并提供本地可触达的静态状态入口或 mock 场景。

### [MINOR] 文案管理不一致

- **Code**：`ReviewDetailClient.tsx` 和 `ErrorState.tsx` 存在硬编码用户可见中文；`ReviewBody.tsx` 的评价图片 alt 使用英文模板。
- **Impact**：违反项目中文单语言文案集中管理约束，后续调整文案或补可访问性文本时容易遗漏。
- **Action**：将 Toast、空态补充文案、分享占位、图片 alt 模板等统一收敛到 `appCopy.reviewDetailPage`。

### [MINOR] 可访问性问题

- **Code**：`StoreSummaryCard.tsx:13` 使用 `div role="button"`；分享和更多图标是可点击 SVG，但缺少明确中文 `aria-label` 和语义化按钮容器。
- **Impact**：`pnpm.cmd run lint` 已报告 `prefer-tag-over-role` warning；键盘和读屏用户无法清楚理解或稳定触发图标操作。
- **Action**：店铺入口改为语义化 `Link` 或 `button`；分享、更多、点赞、踩、评论、展开回复等交互控件补中文 `aria-label`。

## Recommended Fix Direction

### P0：先解决阻塞体验

1. 隐藏 `/review/*` 下的全局 `MainBottomNav`，避免与详情页互动栏重叠。
2. 限制 `BottomActionBar` 的最大宽度和底部安全区行为。
3. 调整详情页主体底部 padding，保证评论列表末尾不被固定栏遮挡。
4. 修复详情页 mock 图片和空态插画路径，避免首屏出现破图。

### P1：补齐静态页面闭环

1. 按 `reviewId` 查找 mock 详情数据，并为 unknown id 展示不可访问空态。
2. 补齐 loading、empty、error、guest login、report、owner delete 等静态状态。
3. 将举报、删除、登录引导从 Toast 占位推进到符合 spec 的弹层/弹窗静态实现。

### P2：补齐互动与可访问性

1. 实现点赞/踩互斥和本地计数变化。
2. 实现评论输入态、回复态、展开回复、评论/回复点赞状态。
3. 统一中文文案和 aria 文案到 `appCopy.reviewDetailPage`。
4. 修复 `StoreSummaryCard` 的语义化控件 warning，并补齐图标按钮可访问名称。

## Verification

- `pnpm.cmd run check:types`：通过。
- `pnpm.cmd run lint`：通过，但报告 `StoreSummaryCard.tsx:13` 的 `prefer-tag-over-role` warning。
- 已确认多处图片路径在 `public/assets` 中不存在，需要修复后再做视觉验收。
- 尚未进行浏览器截图验证；底部重叠问题来自代码结构确认，应在后续修复后用移动端视口复验。

## Follow-up Test Plan

- 移动端访问 `/review/review-retao`，确认只显示评价详情底部互动栏。
- 访问首页、榜单、我的页面，确认全局底部导航仍正常显示。
- 访问 `/review/unknown`，确认展示不可访问空态，且不显示详情旧内容和底部互动栏。
- 验证游客触发点赞、踩、评论、回复、举报时出现登录引导。
- 验证作者删除确认、举报面板、空评论、长评论、二级回复和底部安全区。

## Chrome MCP 审查验证 (2026-05-16)

### 验证方法
- 启动本地开发服务器 `pnpm run dev`（端口 3000 已被占用）
- 使用 Chrome DevTools MCP 访问 `http://localhost:3000/review/review-detail-1`
- 使用 `take_screenshot` 截取移动端视口 (375x812) 页面截图
- 使用 `list_console_messages` 检查控制台错误

### 验证发现

#### [CONFIRMED] 底部导航重叠问题 (BLOCKING)

实际截图确认，评价详情页底部**同时存在两个固定区域**：
1. **全局底部导航** (主导航) - 包含”首页、榜单、发布评价、通知、我的”5 个 tab
2. **评价互动栏** - 包含”说点什么吧...”输入框和点赞/评论统计数

截图显示这两个区域在页面底部发生重叠，全局导航完全遮挡了详情页的互动操作区。用户无法稳定使用底部的核心操作功能。

#### [CONFIRMED] 图片资源 404 错误

Chrome 控制台显示多个资源加载错误：
```
[error] Failed to load resource: the server responded with a status of 400 (Bad Request)
[error] Failed to load resource: the server responded with a status of 404 (Not Found)
```

这些错误对应代码审查中发现的问题：
- 店铺封面：`/assets/mock/mobile-home/stores/store-noodle.jpg`
- 评价配图：`food-tomato-beef1.jpg`, `food-drinks.jpg`, `food-tomato-beef2.jpg`
- 作者头像：`avatar-review-brownbear.webp`, `avatar-review-browngirl.webp`, `avatar-me-longhair.webp`
- 空态插画：`/assets/illustrations/search/empty-search.svg`

#### [CONFIRMED] 页面布局结构

从 Snapshot 分析，页面结构如下：
- 店铺信息卡片 (StoreSummaryCard) - 可点击跳转店铺
- 评价作者信息 (头像、昵称、年级、时间、发布状态)
- 评价正文内容
- 评价配图 (3 张)
- 评价标签
- 评分明细 (口味、性价比、环境、出餐速度)
- 店铺地址和营业时间
- 去店铺按钮
- 评论区域 (标题 32 条评论、最热/最新 Tab)
- 评论列表 (含二级回复)
- 评论输入框 (“说点什么吧...”)
- 底部统计 (点赞 128, 评论 32)

### 设计与实现对比

参考设计图 `docs/design/review-detail/images/mobile-review-detail-normal.png`：
- 整体布局结构基本符合设计
- 店铺卡片样式一致
- 评价内容区域完整
- 评论区实现符合预期
- **底部固定栏**：设计图中展示的是独立的底部互动栏（点赞、踩、评论按钮 + 统计数据），但实现中这部分与全局导航重叠，且与评论输入框区域混在一起

### 审查结论

通过 Chrome MCP 的实际运行验证，确认了代码审查中发现的核心问题：
1. **阻塞问题**：底部导航重叠需优先修复
2. **资源问题**：Mock 图片路径需修复才能做完整视觉验收
3. **功能缺失**：按 reviewId 获取数据、互动状态、权限控制等问题需后续迭代

---

## Assumptions

- “plan 文件夹”按仓库现有结构解释为 `docs/plans/`。
- 本报告只记录评价详情页静态页面审查结果，不直接修复页面实现。
