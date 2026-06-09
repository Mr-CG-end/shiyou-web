---
title: 店铺详情模块实现审查 (2026-05-20)
status: completed
owner: frontend
scope: plans
updated: 2026-05-21
---

# 店铺详情模块实现审查 (2026-05-20)

> **合并说明（2026-05-21）**：本文是主代理审查 + `ui-spec-reviewer` 独立二审合并后的最终版。两份报告高度重合处直接采纳更严的严重级（agent 偏严），并补入 agent 单独发现的 4 条（useMemo 违反 AGENTS.md、骨架缺热门标签、`empty_reviews` 仍显示总数、骨架/装饰元素 a11y 细节）。原仅主代理发现的 5 条（插画文件复用、最新排序用布尔标签、query 注入缺失、useEffect 竞态、divide-x 风格等）保留。

> **再审修订（2026-05-21）**：结合 `ui-spec.md` 逐项复核后，修正原报告中过严或依据不足的严重级：筛选无结果空态从 P0 降为 P1；`useMemo` 违反项目约定从 P0 降为 P1；骨架缺热门标签从 P1 降为 P2；评价卡浏览量从 P1 改为 P2 待确认；`error` 状态隐藏分享按钮缺少 spec 明确依据，不再作为必修项。

## 审查背景

- **Spec 路径**：[docs/design/store-detail/ui-spec.md](../design/store-detail/ui-spec.md)
- **设计稿路径**：`docs/design/store-detail/images/mobile-store-detail-{normal,loading,empty,error,guest-login,review-filter,state-diagram}.png`（`mobile-store-detail-unavailable` 暂缺，spec 已标注待补）
- **实现路径**：
  - 路由：[src/app/(main)/store/[id]/page.tsx](../../src/app/(main)/store/[id]/page.tsx)
  - 状态归一化与纯函数：[store-detail-state.ts](../../src/app/(main)/store/[id]/store-detail-state.ts) + [store-detail-state.test.ts](../../src/app/(main)/store/[id]/store-detail-state.test.ts)
  - 客户端壳与子组件：[_components/](../../src/app/(main)/store/[id]/_components/)
  - 数据：[src/content/mock/store-detail.ts](../../src/content/mock/store-detail.ts)
  - 文案：[src/content/copy.ts:452-551](../../src/content/copy.ts#L452-L551)
  - 插画：[public/assets/illustrations/store-detail/](../../public/assets/illustrations/store-detail/)
- **审查范围**：spec 一致性、状态机正确性、代码规范、可访问性、文案集中度、组件复用。
- **二审来源**：`ui-spec-reviewer` 子代理独立扫描，未读本审查初稿，结论独立产生。

## 总览结论

整体实现质量较高：状态拆分、`sort` 与 `filters` 正交、半屏面板草稿态、`useHideMainBottomNav` 对整页空态的支持都按 spec 落地，文案全部走 [copy.ts](../../src/content/copy.ts) 集中管理，单测覆盖了 parser 与排序筛选的核心分支。截至 2026-05-21 收尾，P0/P1 与可执行 P2 项已落地；剩余 P2-3 为设计资产待办，等待 `mobile-store-detail-unavailable` 专属插画补齐。

---

## Findings

### P0（阻断）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P0-1 | [StoreDetailClient.tsx:178-192](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L178-L192) | 登录引导用 antd-mobile 居中 `Modal`（与评价详情页一致），渲染为屏幕中央卡片 | spec line 154 / line 166 / line 187 明文要求"遮罩、**底部圆角面板**、关闭按钮、主次按钮、底部安全区和文案层级一致"。当前实现没有底部圆角与安全区适配，且评价详情页同样存在该偏差 | 与 spec 期望的视觉层级不一致；安全区底部按钮可能被 home indicator 压住 | 抽出共享组件 `GuestLoginSheet`（基于 antd-mobile `Popup`，bottom 出现，带 `env(safe-area-inset-bottom)` 适配），同时迁移评价详情页的引导。调用方传入标题、描述、主次按钮、关闭文案、触发场景和回跳地址 |

### P1（需修复后再放行）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P1-1 | [StoreDetailClient.tsx:158-166](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L158-L166) | 当 `pageStatus === 'normal'` 且用户应用了"有图"或"已验证"筛选导致 `visibleReviews.length === 0` 时，落回到 `<StoreDetailEmptyReviews/>`，显示文案"还没有公开评价 / 来写下第一条真实体验，帮同学少踩雷。" | spec 中 `empty_reviews` 是"店铺可访问但**暂无公开评价**"的语义；筛选结果为空属于另一种态，应有独立"当前筛选下没有评价 / 调整一下排序或筛选条件试试"类文案与"重置筛选"次按钮 | 用户筛选后看到与场景不符的文案，容易误解为店铺完全没有公开评价 | 区分两类：`pageStatus === 'empty_reviews'`（服务端返回空）走当前组件；`visibleReviews.length === 0 && reviews.length > 0`（前端筛选过滤掉所有）走新的"无匹配筛选结果"组件，提供"重置筛选"按钮。新增对应 copy 键 `appCopy.storeDetailPage.states.noFilterMatches.{title,description,resetAction}` |
| P1-2 | [StoreDetailClient.tsx:131-137](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L131-L137) | 错误态重试回调 `onRetry={() => setPageStatus(data ? 'normal' : 'unavailable')}` 把"`data` 存在但 `reviews` 为空"也判定为 `normal` | 应复用 [`resolveStoreDetailStatus(data)`](../../src/app/(main)/store/[id]/store-detail-state.ts#L62) 重新推导，得到 `'normal' \| 'empty_reviews' \| 'unavailable'` | 错误态点"重新加载"后，无评价店铺会跳到 `normal` 但评价区因 P1-1 路径展示空态，文案场景不连续 | `onRetry={() => setPageStatus(resolveStoreDetailStatus(data))}`，无需复制三态分支 |
| P1-3 | [StoreDetailClient.tsx:106-127](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L106-L127) | `unavailable` 状态下 NavBar 仍渲染右侧"分享店铺"按钮；spec line 54 / line 164 明确"仅保留顶部导航的返回入口" | NavBar 右侧 `Share2` 按钮应在 `pageStatus === 'unavailable'` 时隐藏。`error` 态是否隐藏分享按钮 spec 未明确，不作为本条阻断要求 | 不可访问店铺仍可点"分享"，会向不存在或不可访问的店铺生成分享流程；与 spec 明文偏差 | 抽出 `showShareAction = pageStatus !== 'unavailable'`，并把 NavBar 的 `right` 表达式改为按该值条件渲染 |
| P1-4 | [StoreDetailEmptyReviews.tsx:5,17-23](../../src/app/(main)/store/[id]/_components/StoreDetailEmptyReviews.tsx#L5) | 评价空态插画使用 `unavailableCopy.illustrationAlt`（中文："店铺不可访问空态插画"） | 评价空态属于"暂无公开评价"语义，不是"店铺不可访问"。alt 文本与上下文不符，会误导屏幕阅读器用户 | 可访问性偏差 | 在 `appCopy.storeDetailPage.states.emptyReviews` 内新增 `illustrationAlt: '暂无评价空态插画'`，并改用该 key |
| P1-5 | [StoreDetailClient.tsx:154](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L154) | `StoreReviewToolbar` 始终接收 `reviewsCount={data.reviewsCount}`；`pageStatus === 'empty_reviews'` 时仍可能展示"共 X 条"（如 `?status=empty_reviews` 设计预览或 mock 返回总数 > 0 但 `reviews` 数组为空） | 评价区空态语义下展示非零计数会让用户困惑 | 信息错位 | 当 `pageStatus === 'empty_reviews'` 时传 `0` 或在 toolbar 内根据状态隐藏计数 |
| P1-6 | [StoreDetailClient.tsx:6,62-67](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L62-L67) | `visibleReviews` 用 `useMemo(() => applyStoreReviewSortAndFilters(...), [data, sort, filters])` 包裹 | [AGENTS.md](../../AGENTS.md) 明确："React Compiler 启用，不要默认加 `useMemo` / `useCallback` / `memo` 等手动 memo boilerplate，除非有具体需要"。此处无明确性能理由 | 不符合项目 React Compiler 约定，可能让后续质量规则收紧时变成 lint 阻断 | 移除 `useMemo`，直接在 render 阶段调用 `applyStoreReviewSortAndFilters(data.reviews, sort, filters)`；从 `import` 中删除 `useMemo` |

### P2（应审查）

| # | 位置 | 现状 | 期望 | 影响 | 建议修复 |
|---|------|------|------|------|---------|
| P2-1 | [StoreReviewCard.tsx:102-124](../../src/app/(main)/store/[id]/_components/StoreReviewCard.tsx#L102-L124) | 评价卡 footer 仅展示 `ThumbsUp / ThumbsDown / MessageCircle` 三项；spec line 95 的数据字段包含浏览量，mock 数据 `metrics.views` 和 copy 键 `viewsAriaLabel` 也存在 | 需要产品/设计确认：浏览量是否属于评价卡必展示字段，还是仅作为服务端返回的统计字段 | 实现与数据字段存在潜在不一致，但 spec 未明确要求 UI 展示 | 若确认展示，补一项 `<Eye>`；若确认不展示，在 spec 中明确豁免并清理 mock + copy 中无用字段 |
| P2-2 | [StoreDetailSkeleton.tsx:10-74](../../src/app/(main)/store/[id]/_components/StoreDetailSkeleton.tsx#L10-L74) | 骨架屏依次绘制 hero + summary、score overview、info、reviews，但缺热门评价标签区块 | spec line 162 未明确要求热门标签骨架；但正常态信息区与评价区之间存在 hot tags 模块，loading → normal 切换时可能突然出现 | 视觉稳定性问题 | 可在 info 骨架与 reviews 骨架之间补一段 3-5 个 `rounded-sy-full` `animate-pulse` 的 chip 骨架 |
| P2-3 | [StoreDetailUnavailable.tsx:23-29](../../src/app/(main)/store/[id]/_components/StoreDetailUnavailable.tsx#L23-L29) | unavailable 与 emptyReviews 共用同一张插画 `store-detail-empty-illustration.webp` | spec line 70 备注 `mobile-store-detail-unavailable` 等待重绘。当前复用可以接受，但两个语义不同的状态共用同图会降低区分度 | 视觉一致性 / 状态区分 | 等设计补图后替换为 `store-detail-unavailable-illustration.webp`；在此之前在审查表中保留待办即可 |
| P2-4 | [StoreInfoList.tsx:2,25-31](../../src/app/(main)/store/[id]/_components/StoreInfoList.tsx#L2-L31) | "位置说明"行使用 `Sparkles` 图标；spec icon mapping 仅列出 `MapPin`/`Clock`/`Utensils`，未提到 Sparkles | 位置说明应复用 `MapPin`（与"地址"重复）或选用 `Navigation`/`Compass`/`LocateFixed` 等更语义化的图标。Sparkles 偏装饰，与"位置说明"含义不直接相关 | 与 spec icon source 不一致 | 替换为 `Compass`（或在 spec 中补一条 icon 映射） |
| P2-5 | [StoreReviewToolbar.tsx:36-39](../../src/app/(main)/store/[id]/_components/StoreReviewToolbar.tsx#L36-L39) | 标题旁的计数 `共 X 条` 始终展示 `reviewsCount`（总数），未随 `visibleReviews.length` 同步 | spec 未强约束，但用户筛选 / 排序后看到"共 126 条"但列表只剩 1 条，会有错位感；可考虑在筛选启用时切换为 `共 X / Y 条` 或 `当前 X 条` | 信息密度与筛选反馈（与 P1-5 互补：P1-5 是 empty_reviews 状态，此条是 normal 状态下筛选后） | 取 `applyStoreReviewSortAndFilters(...).length` 作为副值，传入 `Toolbar`，用 `areDefaultStoreReviewFilters(filters) && sort === '综合'` 判定是否显示总数 |
| P2-6 | [StoreReviewToolbar.tsx:19-22](../../src/app/(main)/store/[id]/_components/StoreReviewToolbar.tsx#L19-L22) / [StoreReviewFilterSheet.tsx:92-96](../../src/app/(main)/store/[id]/_components/StoreReviewFilterSheet.tsx#L92-L96) / [copy.ts:517](../../src/content/copy.ts#L517) | `FILTER_CHIPS` 通过下标 `copy.filterChips[0]` / `[1]` 取值；filterSheet 用 `as const satisfies` 自带局部映射。同时 `filterSheet.hasImageLabel = '只看有图'` 与 `reviewSection.filterChips[0] = '有图'` 措辞不一致 | 这种位置耦合在新增"仅看视频"等维度时容易错位；应让 copy 直接以对象暴露：`filterChips: { hasImage: '有图', verifiedOnly: '已验证' }`；同一语义在 toolbar 和 sheet 应保持文案一致 | 维护性 + 一致性 | 调整 copy 结构为 `Record<keyof StoreDetailFilters, string>`；同步更新两个使用方与 `filterChipAriaLabel` 调用；统一 toolbar/sheet 文案 |
| P2-7 | [store-detail-state.ts:99-101](../../src/app/(main)/store/[id]/store-detail-state.ts#L99-L101) | `最新` 排序用 `Number(b.isLatest ?? false) - Number(a.isLatest ?? false)` | 这是一个二值标签的稳定排序而非真正的时间排序；mock 阶段 OK，但 review 数据接入后必须基于 `publishedAt` 时间戳 | 排序语义弱 | spec 已注明前端排序仅做 mock 兜底；在 [store-detail-state.ts:80-103](../../src/app/(main)/store/[id]/store-detail-state.ts#L80-L103) 顶部注释加一行"接入真实数据后请改为按 ISO 时间戳排序" |
| P2-8 | [page.tsx:11-14,20-31](../../src/app/(main)/store/[id]/page.tsx#L11-L31) | 查询参数仅解析 `status / viewer / sheet`；spec 默认 `sort = "综合"`、`filters = {hasImage: false, verifiedOnly: false}`，没有 query 注入路径 | 设计稿状态预览的 `?sort=` / `?hasImage=1` 等暂未支持。当前不阻断，但在 e2e 截图、设计稿状态遍历时不便 | 调试 / 设计核验便利性 | 可后续在 `page.tsx` 与 `store-detail-state.ts` 补 `parseStoreDetailSort` 与 `parseStoreDetailFilters`，由 `StoreDetailClient` 接收 `initialSort/initialFilters` |
| P2-9 | [StoreDetailClient.tsx:58-60](../../src/app/(main)/store/[id]/_components/StoreDetailClient.tsx#L58-L60) | `useEffect(() => setPageStatus(initialStatus), [initialStatus])` 在 URL 切换 / 服务端推断变更时把状态对齐回服务端；但用户已经手动从 `error` 重试到了 `normal`，如果父层因 router refresh 重新传入 `initialStatus='normal'`（或保持 'normal'）也会再次写入，无影响；可若父层传 `error`（罕见）会覆盖用户已修复后的状态 | 当前实现属低风险但 init 同步与本地操作存在轻微竞态 | 风险低，可接受 | 注释里补一句"用户在客户端推进的状态（如 retry）会被服务端意图覆盖；服务端 SSR 不应回退到 error"，避免后续读者误改逻辑 |
| P2-10 | [StoreScoreOverview.tsx:33-43](../../src/app/(main)/store/[id]/_components/StoreScoreOverview.tsx#L33-L43) | 使用 `index === 0 ? '' : 'border-l border-sy-border'` 控制分割线 | 等价方案：`divide-x divide-sy-border` 更声明式；这是 Tailwind 风格偏好，不阻塞 | 代码风格 | 改为 `<ul className="grid grid-cols-4 divide-x divide-sy-border">` + 去掉条件 className |
| P2-11 | [StoreDetailErrorState.tsx:37-43](../../src/app/(main)/store/[id]/_components/StoreDetailErrorState.tsx#L37-L43) | "重新加载"按钮带 `bg-sy-primary` 圆角背景，与 spec line 165 "重新加载（**纯文本**主按钮）" 措辞有歧义 | 若 spec "纯文本按钮" 含义是 "无前置图标"（与"返回上一页不带后置箭头/图标"成对解读），则当前实现 OK；若是 "无背景纯文字"，需改为 `text-sy-primary` 无背景按钮 | 取决于设计意图 | 与设计确认 spec 里 "纯文本按钮" 是否专指"无图标"。建议在 spec 上加一句"按钮可带背景，但不能带图标"消除歧义 |
| P2-12 | [StoreHotTags.tsx:22-26](../../src/app/(main)/store/[id]/_components/StoreHotTags.tsx#L22-L26) | 不可点击的展示型 chip `<span>` 上设了 `aria-label={copy.tagAriaLabel(tag)}` | `<span>` 不可聚焦，`aria-label` 不会被 AT 当成可达元素读出来；spec line 96 / 160 也明确 chips "仅作为展示，不可点击进入筛选" | 多余的 a11y 属性，无害但无效 | 删除 `aria-label`，文本本身已足够；或将 chip 改为 `<button disabled>` 但语义不对，建议直接删 aria-label |
| P2-13 | [StoreDetailSkeleton.tsx:9-75](../../src/app/(main)/store/[id]/_components/StoreDetailSkeleton.tsx#L9-L75) | 外层 `<output aria-label="店铺详情加载中">` 给了 live region label；但内部 `<ul>` 评价骨架块缺 `aria-hidden="true"`，AT 可能遍历进去读出空 `<li>` | 骨架是纯视觉占位，应避免被 AT 逐项遍历 | 屏幕阅读器体验 | 在内部 `<ul>` 上加 `aria-hidden="true"`；live region label 已足够告知"加载中" |

### Nit（无功能影响，可选改进）

| # | 位置 | 建议 |
|---|------|------|
| N-1 | [StoreDetailSkeleton.tsx:24-29,46-49,63-69](../../src/app/(main)/store/[id]/_components/StoreDetailSkeleton.tsx#L24-L29) | `key={index}` 在静态数组上合规，但 lint 严格模式（ultracite）通常推荐稳定 key，可改为 `key={`score-cell-${index}`}` 或常量数组 |
| N-2 | [StoreDetailEmptyReviews.tsx:16-23](../../src/app/(main)/store/[id]/_components/StoreDetailEmptyReviews.tsx#L16-L23) | spec 强调"不在空状态块内重复展示'去评价'按钮"；当前确实没有放按钮，可在 jsdoc 中保留 spec line 引用以防后续回退 |
| N-3 | [StoreHeroSummary.tsx:56-60](../../src/app/(main)/store/[id]/_components/StoreHeroSummary.tsx#L56-L60) | `<p>` 内含 `<span>{copy.locationSeparator}</span>` aria-hidden，但 separator 是中文间隔点 ` · `；可直接以 CSS `gap` + visually-hidden 分隔，简化 DOM |
| N-4 | [store-detail.ts:142-145](../../src/content/mock/store-detail.ts#L142-L145) | `STORE_DETAIL_BY_ID` 同时维护 `shop-1` 与 `store-retao` 两个 key；如果只是为了不同入口的 url 兼容，建议在注释里说明来源；否则收敛到单一 id 减少歧义 |
| N-5 | [store-detail-state.test.ts:14-25](../../src/app/(main)/store/[id]/store-detail-state.test.ts#L14-L25) | `applyStoreReviewSortAndFilters` 测试只覆盖 `sort === '最新'` 的"最新置顶"行为；可补一个"无 latest 标记时保持原顺序"用例 |
| N-6 | [copy.ts:495-499](../../src/content/copy.ts#L495-L499) | `sortChips: ['综合', '最新'] as const` 与 `filterChips: ['有图', '已验证'] as const` 与 P2-4 一并改为对象形式后，aria-label 也能更明确 |

---

## Spec 对齐自检（spec 第 192-202 行验收项）

| 验收项 | 状态 | 备注 |
|--------|------|------|
| Matches ShiYou visual language | ✅ | 米白背景、暖粉主色、圆角卡片、轻阴影、米色 chips 均落地 |
| Mobile H5 surface（390px / max-md） | ✅ | 父壳 `max-w-md` + 滚动单列 |
| Covers required states | ⚠️ | normal / loading / empty_reviews / unavailable / error / permission / filter 都有；筛选无结果未独立成态（P1-1）；登录引导是居中 Modal 非底部 Popup（P0-1）；loading 可补 hot tags 骨架降低跳动（P2-2） |
| 顶部 + 底部导航 | ⚠️ | unavailable 通过 `useHideMainBottomNav` 正确隐藏 bottom；但 NavBar 右侧分享按钮未隐藏（P1-3） |
| 不在评价空态再放"去评价" | ✅ | `StoreDetailEmptyReviews` 仅 title/description |
| 错误态"重新加载"无前置图标、"返回上一页"无后置箭头 | ✅ | 两个按钮均为纯文本（按钮背景的"纯文本"解读见 P2-9） |
| 店铺信息按可用字段条件展示，不强制四行 | ✅ | `buildRows()` 按 `info.address?` 等条件 push |
| 热门标签 ≤ 8 且不可点击 | ✅ | `slice(0, 8)` + `<span>` |
| sort 与 filters 正交、即时生效，半屏面板草稿态 | ✅ | `applyStoreReviewSortAndFilters` + `draftSort` / `draftFilters` |
| 复用评价详情页登录引导抽象 | ⚠️ | 与评价详情页相同代码风格的内联 antd-mobile `Modal`，但未抽成共享组件、未使用底部圆角面板（P0-1） |
| 单一 Chinese copy 入口 | ✅ | 全部组件文案集中在 `appCopy.storeDetailPage.*` |
| 遵循 [AGENTS.md](../../AGENTS.md) React Compiler 约束 | ⚠️ | `useMemo(visibleReviews)` 违反默认约定（P1-6） |

---

## 原推荐修复顺序（已执行）

> 保留原修复顺序用于追溯；当前状态以「执行记录」为准。

1. **P0-1**（抽 `GuestLoginSheet` 并迁移评价详情页）：跨页面共享修复，优先对齐 spec 的底部弹层。
2. **P1-2**（重试回调走 resolver）+ **P1-3**（unavailable 隐藏分享按钮）+ **P1-4**（评价空态 alt 文案）+ **P1-5**（empty_reviews 计数）+ **P1-6**（移除 `useMemo`）：纯前端展示/状态修复，可一并落地。
3. **P1-1**（筛选空态独立化）：新增一组文案和轻量空态组件，避免与真实无评价场景混淆。
4. **P2-2 / P2-4 / P2-6 / P2-7 / P2-10 / P2-12 / P2-13**：低风险一致性与可访问性收尾，能随本次修复一起处理。
5. **P2-1**（浏览量字段决策）：与产品确认"是否展示"，再决定补展示或清理冗余字段。
6. **P2-3 / P2-8 / P2-9 / P2-11 / Nit**：按团队优先级在下次迭代收尾；P2-11 需要与设计澄清"纯文本按钮"措辞。

---

## 执行记录（2026-05-21）

已落地：

- **P0-1**：新增共享 `GuestLoginSheet`，店铺详情页和评价详情页均改为底部 `Popup` 登录引导，带关闭按钮、主次按钮、底部安全区和触发/回跳上下文。
- **P1-1 ~ P1-6**：新增筛选无结果空态与重置筛选；错误态重试复用 `resolveStoreDetailStatus(data)`；`unavailable` 隐藏分享按钮；评价空态改用独立 alt；`empty_reviews` 计数归零；移除 `useMemo`。
- **P2-2 / P2-4 / P2-6 / P2-7 / P2-9 / P2-10 / P2-12 / P2-13**：补热门标签骨架；位置说明图标改为 `Compass`；筛选文案改为对象键；补真实时间戳排序注释；补 `useEffect` 状态覆盖注释；评分概览改 `divide-x`；删除展示型 hot tag 的无效 `aria-label`；评价骨架列表加 `aria-hidden`。
- **P2-1**：用户确认店铺详情 v1 评价卡不展示浏览量；清理店铺详情 mock 类型/数据中的 `metrics.views` 与 `storeDetailPage.reviewCard.viewsAriaLabel`，并在 spec 标注浏览量不作为 v1 卡片展示项。
- **P2-5**：评价区计数支持筛选反馈；默认排序且默认筛选时显示 `共 X 条`，筛选或排序生效后显示 `当前 X 条 / 共 Y 条`，新增文案模板集中在 `appCopy.storeDetailPage.reviewSection.filteredCountTemplate`。
- **P2-8**：支持设计预览 query 参数：`sort=综合|最新`、`hasImage=1|true`、`verifiedOnly=1|true`；新增 parser 与单测，`page.tsx` 将初始排序和筛选注入客户端。
- **P2-11**：错误态保留现有插画和带背景 `重新加载` 主按钮；spec 与组件注释明确“纯文本”指按钮内容不带图标。
- **质量检查阻塞**：修复 `MainLayoutShell.tsx` 与 `NotificationsClient.tsx` 的 effect 返回结构，删除 `review-detail.ts` 未使用导出 `MOCK_REVIEW_DETAIL` / `MOCK_REVIEW_DETAILS`。

暂未处理：

- **P2-3**：`mobile-store-detail-unavailable` 插画等待设计补图。

验证：

- `pnpm run check:types`：通过。
- `pnpm run test -- store-detail-state`：通过，21 个用例通过。
- `pnpm run lint`：通过。
- `pnpm run check:deps`：通过。

---

## 验证清单（修复后需跑）

- [x] `pnpm run lint`
- [x] `pnpm run check:types`
- [x] `pnpm run check:deps`
- [x] `pnpm run test -- store-detail-state`
- [ ] 浏览器走查路径：`/store/shop-1`、`/store/shop-1?status=empty_reviews`、`/store/shop-1?status=unavailable`、`/store/shop-1?status=error`、`/store/shop-1?viewer=guest`（点击"去评价"看登录引导）
- [ ] 半屏面板：打开 → 切换 sort/filter → 点"取消"应不改变列表；点"确定"后列表与顶部 chips 同步
- [ ] 顶部 chips：切换排序立即生效；切换"有图"/"已验证"立即生效；正交并存可以同时开启
- [ ] 筛选到无结果：确认看到的是新的"无匹配筛选结果"组件而非 `StoreDetailEmptyReviews`
- [ ] 登录引导：确认从底部滑出、有圆角、有 `env(safe-area-inset-bottom)` 适配

---

## 来源对照（合并依据）

| 主代理初稿 | ui-spec-reviewer 二审 | 再审后编号 |
|---|---|---|
| P1-3 | P0-1 | **P0-1**（保留阻断） |
| P0-1 | P0-3 | **P1-1**（由 P0 降级） |
| P1-1 | P0-2 | P1-2 |
| P1-2 | P0-4 | P1-3（仅保留 unavailable，error 改为非阻断确认项） |
| P1-4 | P0-5 | P1-4 |
| —  | P1-5 | **P1-5** |
| —  | P0-6 | **P1-6**（由 P0 降级） |
| P1-5 | P1-1 | **P2-1**（改为待确认） |
| —  | P1-3 | **P2-2**（由 P1 降级） |
| P2-1 | —  | P2-3 |
| P2-2 | P1-2 | P2-4 |
| P2-3 | —  | P2-5 |
| P2-4 | P2-1 | P2-6（合并文案不一致） |
| P2-5 | —  | P2-7 |
| P2-6 | —  | P2-8 |
| P2-7 | —  | P2-9 |
| P2-8 | —  | P2-10 |
| —  | P2-2 | **P2-11** |
| —  | P2-4 | **P2-12** |
| —  | P2-3 | **P2-13** |
| N-1 ~ N-6 | — | N-1 ~ N-6 |
