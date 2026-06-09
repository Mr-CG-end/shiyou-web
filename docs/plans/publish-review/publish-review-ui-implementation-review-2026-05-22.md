---
title: 发布评价模块页面设计审查 (2026-05-22)
status: active
owner: frontend
scope: plans
updated: 2026-06-01
---

# 发布评价模块页面设计审查 (2026-05-22)

> 2026-05-23 后续变更：相似店铺确认页（`step === 'similarMatch'`）已在前端下线。本文档已补充浏览器实测结果，并将相似店铺相关内容标记为历史实现差异。

> 2026-06-01 后续决策：发布评价的店铺搜索真实化时，复用搜索模块店铺接口 `GET /api/v1/search?tab=shop&keyword=...&shop_scope=...`，并复用搜索店铺卡片的轻量展示字段。卡片外层行为按场景拆分：搜索页继续作为 `Link` 跳店铺详情，发布页作为 `button` 选择店铺进入发布表单。发布页不再为了保持旧 mock 卡片而伪造接口未返回的范围标签、分类标签、距离、认证和图片字段。

本文审查 `/publish` 发布评价模块的当前实现是否符合 `docs/design/publish-review/ui-spec.md`，重点关注移动 H5 任务流、底部导航栏、左上角返回、发布提交状态、登录回跳和成功反馈。

## 审查范围

- **设计依据**：[docs/design/publish-review/ui-spec.md](../design/publish-review/ui-spec.md)
- **实现入口**：[src/app/(main)/publish/page.tsx](../../src/app/(main)/publish/page.tsx)
- **主客户端组件**：[PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx)
- **发布流程组件**：
  - [PublishStoreSearchStep.tsx](../../src/app/(main)/publish/_components/PublishStoreSearchStep.tsx)
  - [PublishPendingStoreStep.tsx](../../src/app/(main)/publish/_components/PublishPendingStoreStep.tsx)
  - [PublishMainFormStep.tsx](../../src/app/(main)/publish/_components/PublishMainFormStep.tsx)
  - [PublishSuccessScreen.tsx](../../src/app/(main)/publish/_components/PublishSuccessScreen.tsx)
- **主布局底部导航**：[MainLayoutShell.tsx](../../src/app/(main)/MainLayoutShell.tsx) + [MainBottomNav.tsx](../../src/app/(main)/_components/MainBottomNav.tsx)
- **文案入口**：[src/content/copy.ts](../../src/content/copy.ts)

## 总览结论

发布评价模块的信息结构基本完整，店铺搜索、创建待确认店铺、主表单、凭证弹层、确认发布、成功页和游客登录弹层都已有对应实现，且整体视觉语言延续了当前 ShiYou H5 的米白背景、暖粉主色、圆角卡片和单列滚动模式。相似店铺确认页已按 2026-05-23 当前实现下线：`similarMatch` 不再是合法步骤，浏览器访问 `/publish?step=similarMatch` 会回落到店铺搜索页。

但当前实现存在一个需要优先处理的阻断问题：`/publish` 仍显示全局 `MainBottomNav`，而发布评价主表单和创建待确认店铺步骤也各自渲染固定底部操作栏。浏览器在 390×844 视口实测，两者同在页面底部，且都使用底部固定区域，在移动端会产生遮挡或操作竞争。发布评价属于一次性任务流，不应和主底部导航同时抢占底部安全区。

左上角返回本身是合理方向：流程内能从待确认店铺回到搜索页，主表单有脏数据放弃确认。但仍有两个细节需要收口：直接打开 `/publish` 时 `router.back()` 缺少站内兜底；标题节点的 `aria-label` 被标成“返回上一步”，语义不正确。

---

## Findings

### P0-1 底部主导航与发布流程底部操作栏冲突

| 项 | 内容 |
| --- | --- |
| 位置 | [MainLayoutShell.tsx](../../src/app/(main)/MainLayoutShell.tsx)：`showBottomNav = !isReviewRoute && !hiddenByPage`，当前未排除 `/publish`；[PublishMainFormStep.tsx](../../src/app/(main)/publish/_components/PublishMainFormStep.tsx)、[PublishPendingStoreStep.tsx](../../src/app/(main)/publish/_components/PublishPendingStoreStep.tsx) 都有 `fixed inset-x-0 bottom-0 z-40` 底部栏 |
| 现状 | `/publish` 页面仍渲染全局底部导航，同时发布主表单、待确认店铺表单也渲染固定底部提交/确认栏 |
| 浏览器证据 | 390×844 视口下，`/publish?storeId=shop-1` 的发布流程底部栏约 `y=747 h=97`，主导航约 `y=779 h=65`；`/publish?step=pendingStore` 的步骤底部栏约 `y=771 h=73`，主导航约 `y=779 h=65`。两个底部区域发生重叠 |
| 期望 | 发布评价是沉浸式任务流，应隐藏全局主底栏，只保留当前步骤的返回入口和当前步骤底部操作栏 |
| 影响 | 底部按钮可能被全局导航遮挡；用户会同时看到“发布”主 tab 和“发布评价”提交按钮，操作层级混乱；主壳额外 `pb-[calc(96px+env(safe-area-inset-bottom))]` 还会让表单底部留白计算不稳定 |
| 建议 | 在主壳层把 `/publish` 也纳入隐藏全局底栏的路由，或在发布模块挂载期间调用 `useHideMainBottomNav(true)`；推荐路由级隐藏，行为更稳定。隐藏后再确认各步骤自身的 `pb-24/pb-28` 足够避开底部操作栏 |

### P1-1 提交中状态没有保留表单内容

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx) 在 `submitStatus === 'submitting'` 时直接 `return <PublishSubmittingScreen />`；[PublishSubmittingScreen.tsx](../../src/app/(main)/publish/_components/PublishSubmittingScreen.tsx) 是整页居中 loading |
| 现状 | 用户确认发布后，页面从表单切换为整页 loading |
| 浏览器证据 | `/publish?status=submitting&storeId=shop-1` 只显示整页“正在发布你的评价”，没有保留评价店铺、正文、评分、图片等表单上下文 |
| 期望 | spec 明确“评价提交中，底部按钮和表单禁用但内容保留”，以及“页面上方保留表单内容，底部按钮变为发布中...” |
| 影响 | 用户在提交中看不到自己刚提交的内容，也无法判断是否仍在同一条评价上下文；视觉上像跳到了独立中间页 |
| 建议 | 不要在提交中替换整页。继续渲染 `PublishMainFormStep`，传入 `submitting=true`，禁用表单和底部按钮；如需反馈，可在按钮上显示 loading 或加轻遮罩 |

### P1-2 提交失败状态建模存在，但界面不可触达

| 项 | 内容 |
| --- | --- |
| 位置 | [publish-review-state.ts](../../src/app/(main)/publish/publish-review-state.ts) 定义并解析 `submitStatus: "error"`；[PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx) 没有渲染 `error` 分支，mock 提交定时后固定进入成功 |
| 现状 | `?status=error` 只能得到普通页面；真实提交失败时也没有一个贴近底部提交栏的上下文错误和重试入口 |
| 浏览器证据 | `/publish?status=error&storeId=shop-1` 回到普通主表单，底部按钮仍是常规禁用提示，没有“提交失败，请稍后重试”或“重新提交”入口 |
| 期望 | spec 要求提交失败保留表单内容，在底部提交区域附近或 Toast/Dialog 展示“提交失败，请稍后重试”，并提供“重新提交” |
| 影响 | 设计稿中的错误态无法验收；接入真实接口后失败体验会退化成一次性 Toast 或无状态可恢复 |
| 建议 | 增加 `submitError` 或 `submitStatus === "error"` 渲染路径；错误信息靠近底部提交栏展示，主按钮文案切为“重新提交”，且保留全部表单输入 |

### P1-3 成功页“查看评价”实际跳回店铺

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishSuccessScreen.tsx](../../src/app/(main)/publish/_components/PublishSuccessScreen.tsx) 按钮文案是“查看评价”；[PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx) 的 `handleViewReview()` 实际 `router.replace(`/store/${selectedStore.id}`)` |
| 现状 | 成功页主按钮语义是查看评价，但实际行为是进入店铺详情 |
| 浏览器证据 | `/publish?step=success&storeId=shop-1&voucher=uploaded` 点击“查看评价”后实际跳转到 `/store/shop-1` |
| 期望 | 常规提交成功后主按钮“查看评价”，次按钮“返回店铺” |
| 影响 | 用户会认为自己能看到刚发布的评价，结果回到店铺页，主次按钮行为几乎重叠 |
| 建议 | mock 阶段也应生成一个可预览的 review id 并跳到 `/review/{id}`；如果暂时做不到，主按钮文案应降级为“返回店铺”，不要保留“查看评价”的假入口 |

### P1-4 游客登录回跳丢失当前发布上下文

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx) 固定 `submitReturnTo = "/publish"`，登录地址为 `/login?redirect=/publish` |
| 现状 | 游客在带 `storeId`、步骤或其他预览参数的发布页触发登录时，回跳只保留 `/publish` |
| 浏览器证据 | `/publish?viewer=guest&storeId=shop-1` 弹层点击“去登录”后实际跳转到 `/login?redirect=%2Fpublish&tab=code`，`storeId=shop-1` 被丢弃 |
| 期望 | spec 要求登录成功后返回发布评价入口上下文或继续原触发动作 |
| 影响 | 从店铺详情“去评价”进入时，登录后可能丢失店铺对象，回到通用搜索页；用户需要重新找店铺 |
| 建议 | 基于当前 pathname + search 生成 `returnTo`，至少保留 `storeId`；从店铺详情进入时应回到 `/publish?storeId={id}` |

### P1-5 相似店铺确认页已下线，但 spec 仍保留该流程

| 项 | 内容 |
| --- | --- |
| 位置 | [publish-review-state.ts](../../src/app/(main)/publish/publish-review-state.ts) 的 `PublishStep` 与 `parsePublishStep()` 只接受 `storeSearch / pendingStore / reviewForm / success / pendingAudit`；`PublishSimilarMatchStep.tsx` 已不在发布模块文件列表中 |
| 现状 | 前端发布评价流程已不再包含相似店铺确认页；`parsePublishStep('similarMatch')` 在单测中明确期望返回 `undefined` |
| 浏览器证据 | `/publish?step=similarMatch` 回落到“选择评价店铺”入口页，页面无“相似”“可能已经有这个店铺”“都不是，继续创建”等文案 |
| 期望 | 按本次实现目标，前端已下线相似店铺模块；但 `docs/design/publish-review/ui-spec.md` 仍包含相似匹配流程，后续需要产品/spec 决策是否同步删除 |
| 影响 | 如果只看 spec，会误以为相似匹配仍是待验收页面；如果只看代码，则当前实现是闭合的 |
| 建议 | 本审查文档按“相似店铺已下线”登记现状，不建议恢复该模块；另开 spec 同步任务时再处理 `ui-spec.md` 的历史描述 |

### P2-1 左上角返回逻辑基本合理，但缺少直接访问兜底

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishReviewClient.tsx](../../src/app/(main)/publish/_components/PublishReviewClient.tsx) 的 `handleBackOrDiscard()` |
| 现状 | `pendingStore -> storeSearch`、主表单脏数据确认后 `router.back()`，整体符合多步任务流 |
| 风险 | 当用户从底部 tab、外部链接或刷新后直接进入 `/publish`，`router.back()` 可能离开站点或没有有效反馈 |
| 建议 | 保留当前流程内返回逻辑；为 `storeSearch` 和无来源场景增加站内兜底，例如 `storeId` 来源回店铺，否则回首页 |

### P2-2 顶部标题的可访问性标签语义错误

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishStepHeader.tsx](../../src/app/(main)/publish/_components/PublishStepHeader.tsx) 给标题 `<span>` 设置 `aria-label={copy.accessibility.stepBackLabel}`；对应 copy 是“返回上一步” |
| 现状 | 可见标题是“发布评价”，但读屏标签会变成“返回上一步” |
| 期望 | 标题节点应读作页面标题；返回按钮应拥有“返回上一步”或“返回”的可访问名称 |
| 影响 | 读屏用户会把标题误解为返回控件 |
| 建议 | 移除标题 span 上的 `aria-label`，保留纯文本标题；如果 antd-mobile `NavBar` 支持返回按钮文本/aria 配置，应把“返回上一步”放到返回按钮上 |

### P2-3 底部禁用提示漏掉“至少一个评分项”

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishMainFormStep.tsx](../../src/app/(main)/publish/_components/PublishMainFormStep.tsx) 的 ready 判断包含 `ratingsCount > 0`；[copy.ts](../../src/content/copy.ts) 的禁用提示为“请先选择店铺并写满 10 字” |
| 现状 | 用户已选店铺且写满 10 字，但未评分时按钮仍禁用，提示却没有说明缺少评分 |
| 期望 | 禁用原因应覆盖全部提交前置条件：店铺、正文、至少一个评分项，以及人均消费合法 |
| 影响 | 用户可能不知道为什么不能提交 |
| 建议 | 改为更完整的提示，例如“请选择店铺、写满 10 字并至少填写一个评分项”；人均消费错误继续保留在字段下方 |

### P2-4 店铺搜索仍依赖 mock，真实化应复用搜索模块的店铺接口与轻量卡片

| 项 | 内容 |
| --- | --- |
| 位置 | [PublishStoreSearchStep.tsx](../../src/app/(main)/publish/_components/PublishStoreSearchStep.tsx) 当前用 `filterPublishStores(PUBLISH_STORE_DIRECTORY, keyword, scope)` 本地过滤；[PublishStoreCard.tsx](../../src/app/(main)/publish/_components/PublishStoreCard.tsx) 依赖 `PublishExistingStore` 的 `category`、`scopeLabel`、`distanceMeters`、`verified`、`thumbnailUrl` 等 mock 富字段 |
| 接口证据 | `GET /api/v1/search?keyword=食堂&tab=shop&page=1&size=20` 返回 `id`、`name`、`address`、`avg_score`、`effective_review_count`、`avg_price`；`shop_scope=1/2` 对总数有影响，说明范围筛选可由后端处理；带 `lat/lng` 未返回距离字段 |
| 现状 | 发布页店铺搜索视觉和数据都绑定 mock；搜索模块已能用同一个搜索接口渲染店铺结果，但现有 `ShopResultCard` 外层是详情页 `Link`，不能直接给发布页选择场景使用 |
| 期望 | 真实化时复用 `/api/v1/search?tab=shop` 的接口能力和搜索店铺卡片的轻量展示字段；抽出共享卡片内容或共享基础组件，搜索页外层包 `Link`，发布页外层包 `button onSelect` |
| 影响 | 直接把接口结果塞进 `PublishExistingStore` 会产生大量假字段兜底；继续保留发布页 mock 卡片则会让接口接入变成半真实半 mock，且字段来源不清 |
| 建议 | 新增或复用一个发布页店铺搜索 adapter，内部走同一 endpoint，输出发布流程需要的轻量店铺对象；发布主表单对缺失 `scope/category/campusType` 的真实店铺走默认评分维度。后端若要恢复完整发布页卡片信息，需补 `scope`、`category`、`thumbnail_url`、`verified`、`distance_meters` 等字段 |

---

## Spec 对齐自检

| 验收项 | 状态 | 备注 |
| --- | --- | --- |
| ShiYou H5 视觉语言 | 通过 | 米白背景、暖粉主按钮、圆角卡片、真实店铺/食物素材复用方向正确 |
| 相似店铺下线闭合 | 通过 | 前端源码、mock、copy 无相似店铺业务残留；`/publish?step=similarMatch` 回落到店铺搜索页 |
| Spec 与当前实现一致性 | 部分通过 | 当前实现已下线相似店铺模块，但 `ui-spec.md` 仍保留相似匹配流程，需后续单独同步 |
| 左上角返回 | 基本通过 | 流程内返回合理；直接访问兜底和标题 aria 需要修正 |
| 全局底部导航 | 不通过 | `/publish` 仍显示 `MainBottomNav`，与步骤底部栏冲突 |
| 主表单底部提交栏 | 部分通过 | 固定底部栏和安全区写法存在；但被全局底栏干扰 |
| 提交中状态 | 不通过 | 当前是整页 loading，不保留表单内容 |
| 提交失败状态 | 不通过 | 状态模型存在，UI 分支缺失 |
| 发布确认 | 通过 | 居中确认弹窗、不可编辑说明和本地 SVG 状态图标已落地 |
| 发布成功 | 部分通过 | 成功页结构与图标正确；“查看评价”行为不正确 |
| 游客登录引导 | 部分通过 | 已复用统一 `GuestLoginSheet`；但回跳上下文丢失 |
| 店铺搜索真实化 | 待实施 | 后续复用搜索模块 `tab=shop` 接口和轻量店铺卡片；发布页点击行为保持选择店铺，不跳详情 |
| 凭证上传成功/失败互斥 | 通过 | `uploaded` 与 `failed` 分支分离，未同屏展示成功和失败 |
| 中文文案集中管理 | 基本通过 | 发布评价文案集中在 `appCopy.publishReviewPage`；禁用提示需补完整语义 |

## 推荐修复顺序

1. **先修 P0-1**：隐藏 `/publish` 全局底部导航，确认主表单、待确认店铺、成功页在 360-430px 宽度和微信安全区下不被遮挡。
2. **再修提交闭环**：按 spec 改提交中保留表单、补提交失败态和重试入口。
3. **修成功页语义**：让“查看评价”跳到真实或 mock 评价详情；否则调整按钮文案。
4. **补登录回跳**：保留当前 `storeId` 和查询上下文，避免登录后重新选店。
5. **店铺搜索真实化**：复用搜索模块店铺接口与轻量卡片展示；发布页用选择行为包裹共享卡片内容，不继续维护一套依赖 mock 富字段的店铺卡片。
6. **同步相似店铺决策**：如产品确认永久下线，再单独更新 `docs/design/publish-review/ui-spec.md`；本审查不建议恢复已删除代码。
7. **收尾返回与可访问性**：补直接访问兜底、修标题 aria、完善禁用提示。

## 验证建议

- 静态检查：
  - `pnpm run check:types`
  - `pnpm run lint`
  - `pnpm run test -- publish-review-state`
- 移动端浏览器走查：
  - `/publish`
  - `/publish?storeId=shop-1`
  - `/publish?step=pendingStore`
  - `/publish?step=similarMatch`
  - `/publish?viewer=guest&storeId=shop-1`
  - `/publish?status=submitting&storeId=shop-1`
  - `/publish?status=error&storeId=shop-1`
  - `/publish?step=success&storeId=shop-1&voucher=uploaded`
  - 店铺搜索关键词：`食堂`；范围筛选：全部 / 校内 / 校外
- 重点观察：
  - 页面底部是否只出现一个操作区域。
  - 左上角返回是否在每个步骤回到合理位置。
  - 提交中是否保留用户已填写内容。
  - 提交失败是否保留表单并提供重试。
  - 登录后是否回到同一个店铺的发布页。
  - 店铺搜索请求是否走 `/api/v1/search?tab=shop`，搜索页点击跳详情、发布页点击选店铺两种行为是否分离。

## 2026-05-23 浏览器补充验证

本次补充使用本地 in-app browser 在 390×844 移动视口走查发布评价页面，确认以下结果：

- `/publish`：展示“选择评价店铺”，无相似店铺文案，但仍显示全局主导航。
- `/publish?storeId=shop-1`：展示发布评价主表单；发布流程底部栏与全局主导航重叠。
- `/publish?step=pendingStore`：展示创建待确认店铺；步骤底部栏与全局主导航重叠。
- `/publish?step=similarMatch`：回落到“选择评价店铺”，说明相似店铺前端路由已闭合。
- `/publish?status=submitting&storeId=shop-1`：展示整页“正在发布你的评价”，未保留表单。
- `/publish?status=error&storeId=shop-1`：展示普通主表单，无提交失败提示和重试入口。
- `/publish?step=success&storeId=shop-1&voucher=uploaded`：成功页主按钮仍为“查看评价”，点击后进入 `/store/shop-1`。
- `/publish?viewer=guest&storeId=shop-1`：游客弹层点击“去登录”后进入 `/login?redirect=%2Fpublish&tab=code`，未保留 `storeId`。

静态验证补充：发布模块源码、`src/content/mock/publish-review.ts` 和 `src/content/copy.ts` 中未发现相似店铺业务残留；仅 `publish-review-state.test.ts` 保留 `parsePublishStep('similarMatch')` 应返回 `undefined` 的拒绝测试。`pnpm run test -- "src/app/(main)/publish/publish-review-state.test.ts"`、`pnpm run check:types`、`pnpm run lint` 和 `pnpm run check:deps` 均已通过。
