---
title: 榜单模块静态页面评审 (2026-05-16)
status: legacy
owner: frontend
scope: plans
updated: 2026-05-16
---

# 榜单模块静态页面评审 (2026-05-16)

本文为 `rankings` 模块当前静态页面实现的一次性评审快照。评审依据为 `docs/design/ranking/ui-spec.md` 与 `docs/design/ranking/images/` 下的设计图，结合 Chrome DevTools 在 iPhone 视口（390 × 844）下的实际渲染。修复工作以本文 Gaps 列表为基线展开。

## 评审背景

- **Spec**：`docs/design/ranking/ui-spec.md`
- **设计图**：`docs/design/ranking/images/`
- **实现位置**：
  - `src/app/(main)/rankings/page.tsx`
  - `src/app/(main)/rankings/RankingsClient.tsx`
- **路由**：`http://localhost:3000/rankings`
- **视口**：iPhone 390 × 844，touch、mobile emulation
- **依据规则**：`AGENTS.md`、`docs/conventions/frontend.md`、`docs/conventions/copywriting.md`

### 命名差异说明

设计目录 `docs/design/ranking/`（单数）与代码目录 `src/app/(main)/rankings/`（复数）命名不一致。这是有意保留的差异，不视为缺陷：`docs/design/<module>/` 是文档分类约定，URL slug 是路由约定，两者不必 1:1 映射（参考 `auth-login-register` 设计模块对应 `/login`、`/register` 多个路由）。本评审不为此提出修复建议。

## 关键发现摘要

- 22 张店铺 / 食物 / 头像图请求返回 400，mock 数据中的 URL 文件名与 `public/assets/mock/mobile-home/` 下实际文件名不一致，页面卡片大面积显示 emoji 占位。
- 底部导航被渲染两次，layout 已挂载 `MainBottomNav`，`RankingsClient.tsx` 再次渲染。Live DOM 中 nav landmark 数量为 2。
- 筛选半屏面板仅实现 6 个分组中的 2 个，且筛选 chip 全部缺受控状态，Reset / Done 按钮无实际行为。
- 错误状态使用 antd-mobile `ErrorBlock`，骨架屏使用 antd-mobile `Skeleton`，均违反 `AGENTS.md` 中关于卡片 / 页面级视觉结构不应使用 antd-mobile 的约束。
- 全文件 0 处 `sy-*` 设计 token，54 处 raw Tailwind 颜色。

## Gaps（必须修）

### "状态栏与榜单头图"：标题和插画都错
- **Spec**："标题'榜单'居中，头图为校园与美食插画氛围"，并定义 `brandHeaderImageAlt: '校园与美食插画头图'`。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:88-90` 复用 `<HomeBrandHeader />`，渲染的是 wordmark logo "食友 ShiYou" 与右侧学校选择按钮，"榜单"标题从未渲染。
- **Action**：构建独立的 ranking header，居中渲染"榜单"标题与 banner 插画。不要复用 `HomeBrandHeader`，它带有不属于本页的学校 picker。

### "底部导航"渲染两次
- **Code**：`src/app/(main)/layout.tsx:9` 已挂载 `<MainBottomNav />`；`src/app/(main)/rankings/RankingsClient.tsx:13,472` 再次导入并渲染。Live DOM 中 `navCount = 2`，两个 nav 都 `aria-label="首页"`。
- **Action**：移除 `RankingsClient.tsx` 中的 `MainBottomNav` 导入与渲染。

### 店铺 / 食物 / 头像图全部 400
- **Spec**：卡片必须显示真实封面 72-88px。
- **Code**：`src/content/mock/ranking.ts:18,32,47,61,75` 引用 `/assets/mock/mobile-home/stores/store1.jpg` 至 `store4.jpg`，实际文件为 `store-canteen-interior.webp`、`store-hushangayi.webp`、`store-panda-fried-chicken.webp`、`store-retao-canteen.webp`。`coverUrl`（`food1.jpg` 至 `food4.jpg`）与 `avatarUrl`（`avatar1.jpg` 至 `avatar4.jpg`）同样错位。Network 面板显示 22 个图片请求 400，截图中显示灰底 emoji 占位。
- **Action**：将 `src/content/mock/ranking.ts` 中所有 `coverUrl` 与 `avatarUrl` 改为 `public/assets/mock/mobile-home/` 下真实 `.webp` 文件名。

### 店铺卡片缩略图尺寸不达标
- **Spec**："主图 72px-88px"。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:252` `h-16 w-16`（64 px），低于 72 px 下限。
- **Action**：改为 `h-[72px] w-[72px]` 或对应 token。

### 店铺卡片缺右侧 chevron 与可点击行为
- **Image**：`mobile-ranking-shop-normal.png` 每张卡片右边有 `>` chevron，提示点击进入店铺详情。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:268-313` 无 chevron，整卡也不可点击。
- **Action**：用 `<Link href={'/store/' + shop.id}>` 包裹，右侧加 `lucide-react` 的 `ChevronRight`。

### 店铺卡片标签 chip 视觉不符
- **Image**：标签是 outline 或浅色 pill（绿、粉、outline 多色）。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:303-311` 渲染为 10 px stone-50 方块，视觉接近灰色标签。
- **Action**：改为 `rounded-full` pill，配合 rose / amber / sy 色板。

### 缺底部"上榜规则"信息卡
- **Image**：`mobile-ranking-shop-normal.png` 列表底部有粉色信息卡，含小奖杯图标解释榜单方法论。
- **Code**：完全没有；规则文本被挤在顶部"更新于"那行 `src/app/(main)/rankings/RankingsClient.tsx:174-185`。
- **Action**：列表下追加规则卡，文案沿用 `copy.rules.shopScore` 与 `copy.rules.reviewHot`。

### 帖子卡片缺图标与 chevron
- **Image**：`mobile-ranking-review-normal.png` 卡片左侧 inline thumb / comment / eye 小图标，右侧 `>` chevron。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:386-398` 渲染了 lucide 图标但卡片不可点击，无 chevron。
- **Action**：用 `<Link href={'/review/' + review.id}>` 包裹，加 `ChevronRight`。

### 帖子卡片"已验证" badge 颜色错
- **Image**：使用绿色 tinted（已消费验证的设计语言）。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:358-362` 使用 `bg-rose-50 text-rose-400`（粉色），与榜单分数主品牌色撞色。
- **Action**：改用项目已有的 verified-green token / class。

### 筛选半屏面板仅实现 2/6 个分组且硬编码中文
- **Spec**：六个分组（菜品类别、标签、人均价格、学校、店铺范围、校内类型）；`copy.filter.groups` 六个 key 已就位；`mobile-ranking-filter-sheet.png` 六段都画了。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:417-449` 仅渲染"菜品类别"和"人均价格"。第 439 行价格 `['全部', '≤20元', '21-50元', '51-100元', '>100元']` 是 inline 硬编码中文，违反集中文案规则。
- **Action**：补齐其余四个分组（使用 `copy.filter.groups.tags/school/scope/type`）；将所有选项标签迁入 `appCopy.rankingPage.filter.options.*`。

### 筛选面板 chip 无 onClick 与受控状态
- **Image**：选中 chip 粉色 tinted，"全部"默认选中。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:424-430` chip 无 `onClick`；除顶部 `activeChip` 外，其他五维 filter 完全无状态。Reset / Done 按钮仅关闭 popup（`:454-466`），无 reset 与 apply 行为。
- **Action**：为六维 filter 添加 `useState`，接 chip `onClick`，实现 Reset 与 Done。

### 主榜切换 emoji 前缀不在 spec 中
- **Spec**："选中项为粉色文字与短下划线"。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:102,116` 在 tab 标签前加了 🏆 与 🔥 emoji；设计图中是小奖牌 / 火焰图标，不是 emoji。
- **Action**：替换为 lucide `Trophy` / `Flame`，并加 `aria-hidden="true"`。

### 卡片右侧"🔥 + finalScore"也是 emoji
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:274,334` `<span className="text-xs">🔥</span> {shop.finalScore}`。
- **Action**：改为 lucide `Flame` + `aria-hidden`。

### 大量 raw 色值未使用 sy-* token
- **AGENTS.md**："Use `sy-*` design tokens, not raw hex"。
- **Code**：54 处 raw Tailwind 颜色（rose- / slate- / amber- / stone- / orange- / blue- / yellow-）；grep `sy-primary|sy-bg-card|sy-text|sy-border` 对 `src/app/(main)/rankings/` 返回 0 匹配。
- **Action**：`rose-500` → `sy-primary`，`slate-50` → `sy-bg`，`bg-white shadow-sm ring-1 ring-black/5` → `sy-bg-card` + `shadow-sy-sm`。金 / 银 / 铜渐变若无对应 token，至少抽出 `RankBadge` 常量集中色板。

### 页面背景使用 `bg-slate-50` 而非 `bg-sy-bg`
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:85`。

### 散落硬编码中文
- **AGENTS.md**："Do not hardcode scattered user-facing copy"。
- **Code**：
  - `src/app/(main)/rankings/RankingsClient.tsx:66` `useState('全部')`
  - `src/app/(main)/rankings/RankingsClient.tsx:370` `alt={\`${review.storeName} 缩略图\`}`
  - `src/app/(main)/rankings/RankingsClient.tsx:439` 价格选项数组
  - `src/app/(main)/rankings/RankingsClient.tsx:218` 空状态 🏆 emoji；`docs/design/ranking/images/ranking-empty-illustration.webp` 已备好却未用
- **Action**：集中到 `appCopy.rankingPage`；空状态改用现成插画。

### 设计稿提供的空 / 错误插画未使用
- **Files**：`docs/design/ranking/images/ranking-empty-illustration.webp` 与 `ranking-error-illustration.webp` 存在但未迁入 `public/`。当前空状态为 slate 圆圈 + emoji，错误状态为 antd-mobile `ErrorBlock status="disconnected"`，均不匹配设计（`mobile-ranking-empty.png`、`mobile-ranking-error.png`）。
- **Action**：将文件迁入 `public/assets/illustrations/ranking/`，使用 `next/image` 渲染。

### Error 状态使用 antd-mobile ErrorBlock
- **AGENTS.md**：卡片 / 页面级视觉结构不应使用 antd-mobile。
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:3,190-204` 导入并使用 `ErrorBlock` 与 `Skeleton`。Spec 已给出明确文案（`榜单加载失败 / 网络有点慢，点击刷新再试一次 / 重新加载`），加上设计插画足以覆盖。
- **Action**：构建纯自定义 error block（插画 + 文案 + 粉色按钮）；移除 `ErrorBlock` 导入。Skeleton 同理。

### stale_refreshing 状态无法到达
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:71-80` `useEffect` 仅在 `loading` 与 `normal` 之间切换。status 永远不会变成 `stale_refreshing`、`empty`、`error`，spec 列出的状态因此无法可视化验证。
- **Action**：至少加入 dev-only 切换方式（URL 参数或 toggle），让 spec 列出的状态可被静态评审。

### 装饰图标缺 `aria-hidden`
- **Code**：`src/app/(main)/rankings/RankingsClient.tsx:177-179` "i" 信息点缺 `aria-hidden`；所有 🏆 / 🔥 emoji 同样。
- **Action**：所有装饰 glyph 加 `aria-hidden="true"`；emoji 换为 lucide 图标。

### RankBadge 缺 `aria-label`
- **Code**：spec 提供 `rankAriaLabel: (rank) => '第 ${rank} 名'` 未被使用。
- **Action**：`<RankBadge>` 加 `aria-label={copy.rankAriaLabel(rank)}`。

### MainBottomNav `aria-label="首页"` 是 bug（顺带暴露）
- **Code**：`src/app/(main)/_components/MainBottomNav.tsx:44` 将 `aria-label={appCopy.mainNav.home}` 设到 `<nav>` landmark 上，造成读屏将整个导航读作"首页"。
- **Action**：新增 `mainNav.ariaLabel`（例如"底部导航"）并替换。修复落在 `MainBottomNav.tsx`，本评审仅标记。

### HomeBrandHeader 滥用 useMemo（顺带暴露）
- **AGENTS.md**："Do not add `useMemo`/`useCallback`/`memo` boilerplate by default"。
- **Code**：`src/app/(main)/_home/HomeBrandHeader.tsx:6,18-26` 对静态数组使用 `useMemo`，违反 React Compiler 约束。
- 不在本评审范围修复，但构建独立 ranking header 时不应复制此模式。

## Risks（建议复查）

- **双重 scroll padding**：`src/app/(main)/rankings/RankingsClient.tsx:85` 与 `src/app/(main)/layout.tsx:5-7` 都加了底部 safe-area padding，总计约 170 px。建议仅保留 layout 级。
- **价格模板函数签名三处不一致**：`src/content/copy.ts:22` `homePage.rankings.stores.priceTemplate` 与 `:50` `homePage.feed.pricePerPersonTemplate` 均为 `(yuan: string)`；`:120` `rankingPage.priceTemplate` 为 `(yuan: string | number)`。三者语义相同，建议统一为 `(yuan: string | number)`，避免调用方按类型分流。
- **`extraBadge` 仅在 store-3 出现**：UI 行为正确但视觉密度与设计图不一致。
- **RankBadge ribbon 是发明的**：设计图为圆形 medallion，没有 ribbon 切角。
- **inline `style={{ clipPath: ... }}` / `bodyStyle={{...}}`**：`src/app/(main)/rankings/RankingsClient.tsx:48,410`，建议挪到 className。
- **骨架屏 `key={i}`**：`src/app/(main)/rankings/RankingsClient.tsx:231`，ultracite 会警告。
- **"全部"既做状态值又做显示标签**：建议状态键用 `'all'`，显示走 copy 映射。
- **数字未做千分位**：1206 / 980 不致命，但 ≥ 10000 建议 `toLocaleString('zh-CN')`。

## Aligned（与 spec 一致）

- 主榜切换文案 `店铺评分榜 / 帖子热度榜` 正确。
- 帖子热度子榜状态 `hot_all` / `weekly_selected` 与文案 `全站热门评价 / 本周精选评价` 与 spec Implementation Notes 一致。
- 筛选 chip 视觉逻辑（选中粉色 tint / 未选中白底 shadow）符合 spec。
- 前端状态 shape（`rankingType, reviewSubType, activeChip, filterVisible, status`）符合 Implementation Notes。
- `src/content/copy.ts:79-124` 文案 key 覆盖更新时间、空、错误、stale-refreshing、verified、templates。
- `page.tsx` 仅委托给 client；`RankingsClient.tsx` 正确标注 `'use client'`。

## Out of scope（标记，不审）

- 排行榜计算任务 / 服务端快照 / 缓存（后端）
- 已下线店铺、待审核评价过滤（后端 / 管理）
- RBAC、商家认领、商家回复、跨校榜单（不在 v1 前端范围）
- 真实"更新于"时间数据来自后端，本评审仅检查模板渲染

## Skipped

- 空 / 错误 / stale-refreshing 状态视觉无法验证，因为 status 不可达。已列入 Gaps。
- Loading skeleton 仅闪 800 ms，时序敏感，未与 `mobile-ranking-loading.png` 直接对比。
- API 依赖行为（真实数据、筛选生效、跨导航持久化）未断言。
- Next dev 的 `[Fast Refresh]` 日志已忽略；22 个图片 400 是真实问题已上报。

## 建议优先级

### P0：用户立即可见 / 阻塞静态评审
1. 修复 `src/content/mock/ranking.ts` 所有图片路径，恢复卡片视觉。
2. 删除 `src/app/(main)/rankings/RankingsClient.tsx` 中的 `MainBottomNav` 渲染。
3. 提供本地可验证入口，使 empty / error / stale_refreshing 可被静态评审；该入口仅在开发态生效，不得进入生产 UI 或正式路由行为（例如：用 URL query 配合 `process.env.NODE_ENV === 'development'` 守卫，构建产物中应被 dead-code eliminate）。

### P1：spec 主体内容缺失
1. 头图替换为独立 ranking header（标题居中 + banner 插画）。
2. 筛选面板补齐其余 4 个分组与 chip 受控状态，移除硬编码中文。
3. 店铺卡片 / 帖子卡片加 `<Link>` 与 chevron；标签改 pill；缩略图 ≥ 72 px。
5. 错误 / 空 / 骨架屏脱离 antd-mobile，使用自定义元素 + 设计插画（spec 将"榜单状态反馈"列为高优先级）。

### P2：设计 token 与可访问性
1. `rose-/slate-/amber-` 等批量替换为 `sy-*` token，金 / 银 / 铜渐变抽出 `RankBadge` 常量。
2. emoji 全部替换为 lucide 图标 + `aria-hidden`。
3. `RankBadge` 添加 `aria-label`，"已验证"badge 改 verified-green。

### 附带（不属本模块但顺带暴露）
1. `MainBottomNav.tsx` 的 `aria-label="首页"` bug。
2. `HomeBrandHeader.tsx` 的 `useMemo` 滥用。
