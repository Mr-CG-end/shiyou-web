---
title: 排行榜模块 UI 实现审查 (2026-05-19)
status: resolved
owner: frontend
scope: plans
updated: 2026-05-19
---

# 排行榜模块 UI 实现审查 (2026-05-19)

本文对照 `docs/design/ranking/ui-spec.md`、`docs/design/ranking/images/mobile-ranking-review-normal.png`、`docs/design/ranking/images/mobile-ranking-shop-normal.png` 与当前实现整理。旧评审 `docs/plans/rankings-review-2026-05-16.md` 中的图片 400、双底栏、筛选分组缺失、空/错插画未使用等问题已基本修复，本次只记录当前仍影响设计还原和后续修改的问题。

## 审查范围

- `src/app/(main)/rankings/RankingsClient.tsx`
- `src/app/(main)/rankings/_components/RankingsHeader.tsx`
- `src/app/(main)/rankings/_components/ShopRankingCard.tsx`
- `src/app/(main)/rankings/_components/ReviewRankingCard.tsx`
- `src/app/(main)/rankings/_components/RankingFilterSheet.tsx`
- `src/app/(main)/MainLayoutShell.tsx`
- 参考截图：`docs/design/ranking/images/screenshot-review-hot-live.png`、`docs/design/ranking/images/screenshot-shop-normal.png`

## 执行状态

- **当前状态**：已按本文建议和验收反馈完成实现，验证存在无关阻塞
- **已开始时间**：2026-05-19
- **执行范围**：按本文“建议修改顺序”推进，优先处理页面骨架、榜单卡片结构、筛选和收尾交互。
- **进度记录**：
  - [x] 页面骨架：新增白色内容 shell，主 tab 移入 shell 顶部，评价子 tab 居中。
  - [x] 列表卡片：抽共享卡片骨架，统一两类卡片密度和顶部对齐。
  - [x] 评价卡片：按设计稿重排为左图右文结构。
  - [x] 店铺卡片：压缩高度并上移标签。
  - [x] 收尾交互：快捷 chips、URL 保留、底部 padding；店铺榜规则卡按验收反馈不展示。
  - [x] 验收反馈：修正排行榜滑到底部时外层避让区域露出非白色背景的问题。
  - [x] 验证：完成最低成本静态检查或说明阻塞。

### 验证结果

- `pnpm run check:types`：通过。
- `pnpm exec ultracite fix --type-aware --type-check 'src/app/(main)/rankings/RankingsClient.tsx' 'src/app/(main)/rankings/_components/ReviewRankingCard.tsx' 'src/app/(main)/rankings/_components/ShopRankingCard.tsx'`：通过，用于修复并检查本次触碰的排行榜文件格式和 lint。
- `pnpm exec ultracite fix --type-aware --type-check 'src/app/(main)/MainLayoutShell.tsx' 'src/app/(main)/rankings/RankingsClient.tsx'`：通过，用于检查验收反馈修复涉及的外层布局和排行榜入口。
- `pnpm run lint`：仍失败，剩余阻塞为无关文件 `src/libs/api/client.ts` 的既有格式问题。
- `pnpm run check:deps`：仍失败，剩余阻塞为无关文件 `src/content/mock/review-detail.ts` 中 `MOCK_REVIEW_DETAIL`、`MOCK_REVIEW_DETAILS` 两个既有未使用导出。

说明：下方问题条目保留执行前审查记录，完成情况以上方执行状态为准。

## 结论摘要

当前实现的功能完整度比 2026-05-16 版本明显提升，但页面骨架仍偏离设计稿：banner 下方缺少统一的白色大圆角内容面，主榜 tab 被做成独立悬浮卡，评价子 tab 左对齐；列表卡片虽然已拆成组件，但店铺榜和评价榜的共同卡片结构没有抽出，导致两类卡片在间距、图片位置、分数区、chevron 和内容密度上不一致。两类榜单卡片都需要按同一套榜单卡片语言收敛：主图与标题区顶部对齐，右侧分数和 chevron 统一，垂直间距更紧凑；店铺卡片重点上移标签区域，评价卡片重点重排为左图右文结构。

## P0：页面结构与主导航区

### 1. banner 下方缺少整体白色内容卡片

- **设计稿**：header 插画下方是一整块白色大圆角内容面，主榜切换、子 tab、筛选 chips、榜单说明和列表都落在这个面里，视觉类似登录页的主白色面板。
- **当前实现**：页面根容器是 `bg-sy-bg`，主内容从 `RankingsClient.tsx:141` 开始直接铺在米白背景上；没有包裹主内容的白色 rounded top sheet。
- **影响**：页面层级变散，主 tab、chips、列表像多个悬浮模块拼在一起，和设计稿“banner + 白色内容面”的结构不一致。
- **建议**：在 `RankingsHeader` 后增加一个主内容 shell，例如 `rounded-t-sy-xl bg-sy-bg-card`，把主 tab、子 tab、chips、说明、状态和列表全部放入；背景只作为页面底色，不承担内容面。

### 2. 主榜 tab 不应是独立悬浮方形卡片

- **设计稿 / UI spec**：主榜切换是白色内容面顶部的一行，两项均分，选中态是粉色文字和短下划线；不是单独浮在 header 上的卡片。
- **当前实现**：`RankingsClient.tsx:101-138` 用 `absolute -bottom-6 left-[5%] w-[90%] rounded-sy-xl bg-sy-bg-card p-1 shadow-sy-md ring-1` 做了一个独立悬浮 tab 卡，并额外加了中间竖线。
- **影响**：tab 离设计稿过重，内容面起点也被 `pt-10` 强行让位，后续布局都被这个悬浮结构牵着走。
- **建议**：移除 absolute 悬浮容器，把主 tab 移入白色内容 shell 顶部；保留两项均分、图标、active underline 和底部分隔线即可。

### 3. 评价子 tab 应居中，而不是左侧贴边

- **设计稿**：`全站热门评价 / 本周精选评价` 是居中的 segmented control，宽度接近内容区中部，不贴左边。
- **当前实现**：`RankingsClient.tsx:141-170` 使用 `inline-flex`，父容器没有 `justify-center`，所以子 tab 从左侧开始。
- **影响**：评价榜首屏视觉重心偏左，和设计稿的居中节奏不一致。
- **建议**：用 `flex justify-center` 包裹子 tab，并给 segmented control 一个稳定宽度，例如 `w-full max-w-[320px]` 或按设计稿比例设置。

### 4. 顶部快捷 chips 与设计稿内容不一致

- **设计稿 / UI spec**：快捷 chips 默认包含跨维度入口，例如 `全部`、`米饭套餐`、`食堂档口`、`校门口小店`、`奶茶咖啡`、`夜宵小吃`、`筛选`；评价榜设计图里还出现 `已验证`。
- **当前实现**：`RankingsClient.tsx:174-205` 只遍历 `copy.filter.options.category`，因此只能展示菜品类别，无法展示 `已验证`、店铺范围或校内类型这类高频筛选。
- **影响**：顶部快捷筛选的业务含义变窄，和设计稿中“常用筛选快捷入口”的信息结构不一致。
- **建议**：单独定义 `quickChips`，不要直接复用 category options；chip 状态可以映射到对应 filter key，例如 `已验证` 映射到 tags 或 verified 类筛选。

## P1：卡片结构与复用

### 5. 店铺卡片和评价卡片缺少共享卡片骨架

- **设计稿**：两类榜单卡片共享明显的结构语言：排名徽章、主图、标题区、右侧分数、右侧 chevron、底部指标/标签。
- **当前实现**：`ShopRankingCard.tsx` 和 `ReviewRankingCard.tsx` 只有 `RankBadge` 复用，卡片 shell、分数区、图片容器、chevron 和基础间距都各自实现。
- **影响**：两类卡片的密度和对齐方式分叉。后续修店铺卡片高度或评价卡片布局时，容易继续产生双份样式漂移。
- **建议**：抽一个轻量共享骨架即可，不要做过度抽象。可优先复用 `RankingCardShell`、`RankingScore`、`RankingMedia`、`RankingChevron` 这类低风险结构，内容区仍由店铺/评价各自渲染。

### 6. 评价卡片布局与设计稿差异较大

- **设计稿**：评价卡片左侧是排名和 72px 左右主图，右侧顶部是店铺名、作者、时间、已验证，摘要和指标紧跟在右侧内容流里。
- **当前实现**：`ReviewRankingCard.tsx:27-72` 先渲染标题行和作者行，再在下一行渲染图片 + 摘要；主图没有和标题区形成同一行的左图右文结构。
- **影响**：评价卡片比设计稿更高，图片位置下沉，首屏可见卡片数量减少，也削弱了榜单快速扫读体验。
- **建议**：调整为一行主布局：排名 + 图片 + 内容区 + 分数/chevron；作者、时间、已验证放在标题下方，摘要和互动指标在同一内容列内。

### 7. 榜单卡片整体信息密度需要统一压缩

- **设计稿**：店铺榜和评价榜都更强调榜单扫读效率，卡片应紧凑、稳定，列表能展示更多条目；店铺标签靠近评分/人均/评价数信息行，评价摘要和互动指标也应紧跟右侧内容流。
- **当前实现**：`ShopRankingCard.tsx:22` 外层 `p-3`，`ShopRankingCard.tsx:51-78` 多处 `mt-1` / `mt-1.5` / `mt-2`，标签行独立下沉；`ReviewRankingCard.tsx:27-72` 将标题/作者行和图片/摘要拆成上下两段，也放大了卡片高度。
- **影响**：两类榜单的信息密度下降，排行榜变得像普通信息卡片流；评价榜首屏可见条目尤其受影响。
- **建议**：在共享卡片骨架内统一压缩垂直间距；店铺标签上移并靠近指标行，评价摘要和互动指标收进同一内容列；如果标签或指标过多，限制单行展示数量，避免换行撑高。

### 8. 榜单主图与内容顶部需统一对齐

- **设计稿**：店铺主图与店铺名顶部对齐，评价主图也与店铺名、作者、时间等右侧信息形成同一条扫描线。
- **当前实现**：店铺卡片外层是 `items-stretch`（`ShopRankingCard.tsx:22`），图片在排名徽章之后直接参与 flex；评价卡片主图下沉到第二行，没有和标题区形成同一行的左图右文结构。
- **影响**：两类卡片第一眼不够整齐，尤其在不同店铺有 `extraBadge`、不同评价摘要长度变化时，内容起伏更明显。
- **建议**：共享卡片 shell 改为 `items-start`；排名、图片、标题行、分数区使用同一个顶部对齐基准。评价卡片应和店铺卡片一样采用 `排名 + 图片 + 内容区 + 分数/chevron` 的主布局，内容差异只放在内容区内部处理。

### 9. 标签和指标区域应靠近主信息，视觉重量保持轻量

- **设计稿**：标签和互动指标都贴近主信息，视觉为轻量 outline / 浅色 pill 或低权重文本，不应成为卡片最低处的大块色带。
- **当前实现**：`ShopRankingCard.tsx:78-87` 标签在独立 `mt-2 flex flex-wrap` 中，使用 `bg-sy-tag-bg-junior` 的实底色；评价卡片的摘要和互动指标同样因为分段布局而下沉。
- **影响**：卡片高度被次级信息拉开，且标签或指标面积容易抢过标题、分数等主信息。
- **建议**：店铺标签行上移到指标行之后的紧邻位置，评价互动指标贴近摘要下方；降低标签背景强度或改为浅 outline；控制最大展示数量和换行策略。

### 10. 店铺榜底部“上榜规则”信息卡按验收反馈不展示

- **设计稿**：店铺榜列表底部曾有粉色规则说明卡，带奖杯插画/图标和 chevron。
- **验收反馈**：该规则卡不需要展示，避免列表底部出现额外收尾卡片。
- **当前实现**：保留顶部榜单说明行，店铺榜列表后不追加规则卡。
- **建议**：后续除非产品重新确认需要底部规则说明，否则不要恢复该规则卡。

## P2：细节、交互与可维护性

### 11. 主榜文案与 UI spec 存在命名差异

- **UI spec**：主榜文案要求使用 `店铺评分榜 / 帖子热度榜`。
- **当前实现**：`copy.ts` 中 `rankingPage.tabs.reviewHot` 是 `评价热度榜`，页面也渲染该文案。
- **影响**：产品口径不一致。设计图里的确出现“帖子热度榜”，建议以 spec 为准，除非产品已明确改名。
- **建议**：将 `评价热度榜` 改回 `帖子热度榜`，或在 spec 中记录产品改名决策。

### 12. URL 参数只保留主榜，未保留子榜和筛选

- **UI spec**：建议 URL 保留 `type`、`subType` 和常用筛选参数；返回排行榜时应保留主榜、子榜、筛选条件和滚动位置。
- **当前实现**：`page.tsx:9-14` 只读取 `type`；`reviewSubType` 和 `filters` 都是本地 state，切换后不会写入 URL。
- **影响**：从详情页返回或分享链接时，无法恢复具体子榜和筛选视图。
- **建议**：先实现 `subType` 和关键筛选 query 的读写；滚动位置可作为后续路由恢复问题单独处理。

### 13. 筛选面板的重置不会关闭或提交，交互语义不够清楚

- **设计稿 / UI spec**：`重置` 清空筛选，`完成` 应用筛选。
- **当前实现**：`RankingFilterSheet.tsx:102-116` 中重置只调用 `onReset`，完成只关闭；由于外层 state 已即时变更，`完成` 实际不是“应用”，而是“关闭”。
- **影响**：当前可用，但交互语义和设计稿不完全一致；用户在面板里点击选项时，列表背后的状态已经改变。
- **建议**：如果要贴近“完成应用”，面板内部维护 draft filters，点击完成后再提交；重置可重置 draft 并保留面板打开。

### 14. 底部 padding 可能重复

- **当前实现**：`MainLayoutShell.tsx:15-18` 已给非详情页 main 添加 `pb-[calc(96px+env(safe-area-inset-bottom))]`；`RankingsClient.tsx:97` 又添加 `pb-[calc(env(safe-area-inset-bottom)+80px)]`。
- **影响**：列表底部留白过大，尤其店铺榜截图中底部会出现长空白。
- **建议**：排行榜页面只保留 layout 级底部避让；页面内部仅在必要时给列表末尾增加小间距。

## 已对齐项

- 已使用独立 `RankingsHeader`，不再复用首页 `HomeBrandHeader`。
- 已复用 `RankBadge`，且排名具备 `aria-label`。
- 店铺/评价卡片已可点击，并包含 chevron。
- 图片路径已指向 `public/assets/mock/mobile-home` 下真实资源。
- 筛选面板已补齐 6 个分组，文案集中在 `appCopy.rankingPage.filter`。
- 空、错、加载、stale refreshing 状态均有可视化入口，且空/错插画已迁入 `public/assets/illustrations/ranking/`。
- 当前实现已大量使用 `sy-*` token，旧评审里的 raw Tailwind 色值问题基本关闭。

## 建议修改顺序

1. 先改页面骨架：新增白色内容 shell，主 tab 移入 shell 顶部，评价子 tab 居中。
2. 再改列表卡片：抽共享卡片骨架，统一压缩两类卡片的信息密度和顶部对齐；按设计稿重排评价卡片，店铺卡片上移标签。
3. 最后补交互和收尾：快捷 chips 改成跨维度配置，按反馈不展示店铺榜规则卡，处理 `subType` / filters URL 保留和重复底部 padding。
