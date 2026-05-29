---
title: 搜索模块阶段计划
status: integration_pending
owner: frontend
scope: plans
updated: 2026-05-28
---

# 搜索模块阶段计划

本文记录前台搜索模块的当前完成度、需求边界、阶段任务和验收方式。搜索入口为 `/search`，由首页顶部搜索框承接进入；实现位于 `src/app/(main)/search/page.tsx` 和 `src/app/(main)/search/_components/`。搜索模块只承担前端 UI、状态机和参数透传，召回、排序、纠错、距离计算由后端负责；UI 规格已经按"移除筛选 Tab、统一一种排序"的方向收敛为「帖子 / 店铺」二选一切换，默认选中「帖子」。

## 当前完成度

已完成的前端基础：

- `/search` 路由已实现真实页面，私有组件集中在 `src/app/(main)/search/_components/`：`SearchHeader.tsx`（搜索输入 + 清空 + 取消）、`SearchResultNav.tsx`（仅「帖子 / 店铺」两项切换）、`SearchSuggestions.tsx`（最近搜索）、`SearchStates.tsx`（loading 骨架 / empty / error）、`ShopResultCard.tsx`（店铺卡，已精简为店名 / 缩略图 / 评分 / 人均 / 评价数 / 位置 / 关键标签，去掉了学校与校内类型行）。
- 状态机覆盖 `keyword`、`resultType: 'posts' | 'shops'`、`status: 'suggestions' | 'normal' | 'loading' | 'empty' | 'error'` 五态互斥；mock 状态切换由 `src/app/(main)/search/search-state.ts` 提供。
- 类型契约集中在 `src/types/search.ts`：`SearchResultType` / `SearchStatus` / `SearchShopResult` / `SearchPostResult = Omit<ReviewFeedItem, 'distanceMeters'>` 已冻结；搜索帖子卡复用 `HomeReviewCard` 并以 `showDistance={false}` 不展示距离行。Phase 3 将进一步把 `SearchPostResult` 收紧为 `Omit<ReviewFeedItem, 'distanceMeters' | 'categoryKey'>`（搜索结果不参与分类筛选）。
- 搜索模块的所有用户可见中文统一通过 `appCopy.searchPage` 暴露：输入占位、最近搜索、二 Tab 文案、空态 / 错误态 / 重试按钮文案。
- mock 数据集中在 `src/content/mock/search.ts`：最近搜索 4 条、店铺结果 3 条、帖子结果通过 `toSearchPostResult()` 从首页 mock 映射而来（剥离 `distanceMeters`）。
- UI Spec (`docs/design/search/ui-spec.md`) 已明确：不得使用「全部」Tab、不实现拼音/错别字纠正、不实现多级排序、不实现地图视图，URL 参数维度仅 `keyword` 与 `type=posts|shops`。

## 待完成项

需要后续补齐的工作：

- 真实数据 adapter `src/libs/api/search.ts` 尚未建立；当前页面只消费本地 mock，没有走 `GET /api/v1/search`。
- 本地 Next mock route `src/app/api/search/route.ts` 尚未建立，未来切真接口前需要作为本地兜底。
- 搜索结果加载、分页、Tab 切换、关键词重提交、单飞控制和错误回滚的页面级数据流尚未与 adapter 接线。
- 单元 + 属性测试：adapter 参数清洗、字段映射、错误归一；mock route 路径分支；reducer 单飞与翻页回滚。
- 移动 H5 真机验收：360px / 390px / 430px 视口下的二 Tab 切换、长关键词截断、最近搜索清空、空态 / 错误态、底部不被微信 H5 工具条遮挡。
- 测试环境接口契约对齐：见下文 Phase 7 的「Apifox 待对齐清单」。

明确不属于搜索模块的能力：

- 拼音 / 错别字纠正、自动补全、热搜词、复杂多级排序（评分 / 距离 / 时间 / 热度切换）、地图视图、收藏店铺、关注用户。
- 搜索召回算法、排序权重、距离计算、学校归属维护、敏感词过滤、广告与营销弹窗。
- 后台管理端搜索分析、搜索词统计、搜索运营配置。
- 桌面端独立布局、英文占位文案、登录拦截（搜索页本身不拦截游客，登录引导由具体目标页或互动组件触发）。
- 不在请求中传 `schoolId` / `school_id`；不在请求中传 `sort` / `order` / `tag_ids`（统一排序由服务端默认；筛选 Tab 已移除）。

## 设计风格约束

搜索模块后续修改必须延续现有食友移动端设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/search/ui-spec.md` 和参考图优先，其次是 `DESIGN.md` 与 `src/styles/global.css` 中的 ShiYou token。
- 保持暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角搜索框、轻插画氛围、真实食物 / 店铺图片、可信评价语气。搜索页的信息密度可以高于首页，但不得退化为冷色后台或通用 SaaS 列表。
- 样式实现优先使用 `bg-sy-*`、`text-sy-*`、`border-sy-*`、`rounded-sy-*`、`shadow-sy-*` 等项目 token；不要临时引入随机 hex 色、重阴影、玻璃拟态、深色科技风或大面积复杂渐变。
- `antd-mobile` 只承接 PullToRefresh、Toast 等移动端交互能力；二 Tab 切换、卡片、骨架屏、空态 / 错误态继续按现有自定义组件风格实现。
- 结果类型切换始终只展示「帖子 / 店铺」两项；选中项用粉色文字 + 短下划线；不得引入第三项 Tab，不得引入"全部"作为默认态。

## 阶段计划

### Phase 0：规格与模块边界对齐（已完成）

目标：把搜索作为完整前台模块规划，明确边界与不做事项。

- 核对 `docs/design/search/ui-spec.md`，确认顶部搜索输入区、最近搜索、二 Tab 切换、帖子卡、店铺卡和五态反馈。
- 明确搜索 Tab 仅有「帖子」和「店铺」两项，默认选中「帖子」；规格明确禁止"全部"Tab。
- 明确前端不实现召回、排序、纠错、距离计算与学校归属，相关字段由后端返回。
- 在本计划中区分前端可实现能力与后端 / 配置能力。

验收：

- UI spec 已包含搜索完整结构、状态和交互。
- 本计划「明确不属于搜索模块的能力」与 UI spec `Negative constraints` 一致。

### Phase 1：搜索静态结构与视觉骨架（已完成）

目标：让搜索页具备可浏览的移动 H5 主界面。

- 建立 `src/app/(main)/search/page.tsx` 页面入口与 `_components/` 私有组件目录。
- 实现状态栏、搜索输入区、最近搜索、二 Tab 切换、帖子卡、店铺卡、loading 骨架、empty、error 五态。
- 按 UI spec 对齐移动端单列布局、卡片间距、图片比例、底部安全区。
- 后续视觉调整必须参照已有搜索 UI spec 和 ShiYou token，不引入新的页面视觉体系。

验收：

- `/search` 首屏可见搜索核心结构而非占位页。
- 360px-430px 宽度下无横向滚动、二 Tab 不溢出、长关键词单行截断。
- 搜索私有组件仍位于 `src/app/(main)/search/_components/`。

### Phase 2：状态机与交互闭环（已完成）

目标：搜索页内的关键交互可在不依赖真实接口的前提下闭环。

- 状态字段：`keyword`、`resultType: 'posts' | 'shops'`、`status: 'suggestions' | 'normal' | 'loading' | 'empty' | 'error'`，五态互斥。
- 关键词为空 / 仅空格 → 不发请求，保持 `suggestions` 态。
- 提交关键词 → 默认进入 `posts` Tab；切换 `resultType` 不丢 `keyword`。
- 最近搜索点选 = 等价于在输入框填入并提交；清空入口可一键删除最近搜索。
- 取消按钮回到上一页或首页，搜索页本身不拦截游客。
- 错误态不退化为空态：搜索服务不可用时展示「搜索服务暂时不可用，请稍后再试」+「重新搜索」。

验收：

- 五态可被手动切换并相互隔离；不会同时展示 loading 和结果卡。
- 切换 Tab 不会清空 keyword 也不会回退到 suggestions。
- 关键词为空时不发起请求、不展示空态卡片。

### Phase 3：搜索数据边界与真实接口契约（待完成）

目标：把页面组件与本地 mock 解耦，通过明确 adapter 与 mock route 承接未来真实接口。

**类型契约（`src/types/search.ts`）：**

- `SearchQuery = { keyword: string; tab: 'review' | 'shop'; page: number; size: number; lat?: string; lng?: string }`，不含 `sort` 与 `tag_ids`（前端不传）。
- 前端用 `SearchResultType = 'posts' | 'shops'`；adapter 内部映射 `'posts' → 'review'`、`'shops' → 'shop'`。
- 把 `SearchPostResult` 调整为 `Omit<ReviewFeedItem, 'distanceMeters' | 'categoryKey'>`：搜索结果不参与首页分类筛选，`categoryKey` 不需要保留，避免 adapter 编造默认值。
- 新增 `SearchReviewItem`、`SearchShopItem`、`SearchTabPagination`（对齐后端实际下发字段，详见 Phase 7 字段表）。

**adapter 必做的 8 条转换（`src/libs/api/search.ts`，与后端字段名 / 类型无关，前端独立完成）：**

1. **`id: integer → string`**：后端 `id` 是整数，前端类型统一用 string；adapter 用 `String(item.id)` 转换。
2. **`verified_status: int → verified: boolean`**：后端确认保 int，由 adapter 映射；映射规则待后端在 Apifox 描述里写明枚举语义，前端暂按 `verified_status >= 2` 视作已验证消费，并在常量里集中定义阈值，不在 UI 层使用魔法数字。
3. **`avg_price: number | null → pricePerPerson: string`**：null / undefined 时兜底为空串，UI 层判断空串则不渲染「¥/人」行。
4. **`tab` 命名映射**：请求时 `posts → review`、`shops → shop`；响应时把 `data.review_tab` / `data.shop_tab` 映射回前端 `posts` / `shops` 通道。
5. **`lat` / `lng` 序列化**：传入 number，adapter 做 `Number.isFinite` 校验 + `toFixed(6)` 字符串化；任一非法时**两者一起丢弃**，避免后端按残缺坐标计算距离。
6. **错误响应体 `data` 缺失兜底**：实测 `keyword=""` 返回 `{ code: 400, message: "参数错误" }`，无 `data`。adapter 必须在错误分支容忍 `data` 缺失，归一为 `http` 错（不是 `shape` 错），并把 `message` 文案透传给 UI。
7. **`tags: [{id, name}]` 映射到 `keyTags: string[]`**：与首页 `/api/v1/reviews/` 格式一致；adapter 取 `tag.name` 并 `slice(0, 2)`（UI 最多显示两个标签）。
8. **丢弃 UI 不消费的字段**：`comments[]`、`hot_score_version`（review_tab 上）等不进前端类型；adapter 层显式丢弃，避免类型噪声和无意义的对象引用。

**参数清洗（adapter 入口）：**

- `keyword.trim()` 非空校验、`page ≥ 1`（默认 1）、`size ∈ [1, 20]`（默认 20，与首页信息流一致）。
- 请求复用已有 `getBackendJson` HTTP 客户端，不新建客户端。
- 错误归一为四类：`network` / `http` / `shape` / `empty`，与首页 adapter 同构。

**本地 mock route（`src/app/api/search/route.ts`）：**

- 仅导出 GET。
- keyword 为空 / 仅空格 → 返回 `suggestions` 等价响应（前端 adapter 在这种情况下应直接不发请求，mock route 兜底）。
- `tab=review` 与 `tab=shop` 分别返回 `review_tab` / `shop_tab` 两套 mock 数据；`size` 超 20 截断。
- 响应 envelope 与后端约定保持一致：`{ code: 200, message: "成功", data: { keyword, review_tab?, shop_tab? } }`。

验收：

- adapter 在 `keyword` 非法、`page`/`size` 越界、`lat`/`lng` 为 `NaN`/`Infinity` 时返回稳定 fallback，不抛出。
- adapter 序列化请求不包含 `sort`、`tag_ids`、`schoolId`、`school_id` 任一字段。
- mock route 在 `tab=review` / `tab=shop` 下返回结构与 adapter 期望一致；同一 keyword 下两 Tab 都有数据。
- `rg "sort=|tag_ids|schoolId|school_id" src/libs/api/search.ts src/app/api/search/route.ts` 零匹配。

### Phase 4：搜索结果加载、分页与状态切换（待完成）

目标：搜索结果的加载语义完整，关键词重提交、Tab 切换、加载更多、错误重试互不干扰。

- 提交关键词时：
  - 触发 `tab=review` 第一页；切到 loading；成功后切到 normal 或 empty；失败切到 error。
  - 同一关键词重复提交时，先取消上一次在飞请求或丢弃其结果（参考 `src/app/(main)/_home/homePageReducer.ts` 的 `inFlightToken` 单飞模式）。
- 切换 Tab 时：
  - 触发当前 keyword 下该 Tab 的第一页；保留 keyword 与最近搜索。
  - 旧 Tab 的列表与分页状态可保留缓存以避免回切重新加载（可选优化）。
- 触底加载更多：
  - 仅追加当前 Tab 的下一页；不重定位。
  - 加载更多失败回滚 `pagination.page` 一格；不切换全页错误态，仅在底部展示重试入口。
- 关键词为空 / 仅空格：
  - 不发请求；切回 `suggestions`。
- 错误态：
  - 「重新搜索」按钮在 `error` 态下以当前 keyword + 当前 Tab 重发请求，不切换 Tab。
- 暴露稳定 `data-testid`：`search-input`、`search-result-nav`、`search-feed-loading`、`search-feed-empty`、`search-feed-error`、`search-feed-retry`、`search-feed-pagination-loading-more`、`search-feed-pagination-end-of-list`、`search-suggestions`，便于 Phase 6 视口验收与回归测试。

验收：

- 提交、切换 Tab、加载更多、清空、重试这五条交互可在 dev server 下逐一手动验证。
- 加载更多失败后再次触底不会因 `page` 错位丢页或跳页。
- 没有同一关键词下两个 Tab 都在加载的并发状态；旧请求结果不会覆盖新关键词结果。

### Phase 5：状态、文案与可维护性收尾（待完成）

目标：搜索模块达到后续联调和回归可维护的状态。

- 检查搜索模块所有用户可见中文是否走 `appCopy.searchPage`；不允许散落字面量。
- 清理本阶段引入的未使用变量、无效导入、孤儿 mock 文件。
- 单元 + 属性测试：
  - `src/libs/api/search.test.ts`：参数清洗、字段映射、四类错误归一；使用 fast-check 覆盖 `keyword` / `page` / `size` / `lat` / `lng` 的边界 Property。
  - `src/app/api/search/route.test.ts`：keyword 为空 / 非法 / 正常、`tab` 取值、`size > 20` 截断、空响应分支。
  - 页面级 reducer 测试：单飞、Tab 切换、加载更多回滚的 Property（与首页 reducer 风格对齐）。
- 通过 `pnpm run check:types` / `pnpm run lint` / `pnpm run check:deps` / `pnpm run test`。

验收：

- `rg "搜索|帖子|店铺|最近搜索|换个关键词|搜索服务暂时不可用|重新搜索" src/app/(main)/search` 全部命中 `appCopy.searchPage` 引用或必要常量，没有硬编码。
- `pnpm run test -- src/libs/api/search.test.ts src/app/api/search/route.test.ts` 全绿。
- `pnpm run check:types` 与 `pnpm run check:deps` 通过；`pnpm run lint` 不引入新违规。

### Phase 6：移动 H5 真机验收（待完成）

目标：确认搜索页在真实移动端约束下可用。

- 检查 360px、390px、430px 视口下二 Tab 不溢出、长关键词截断、最近搜索清空确认。
- 检查 loading 骨架不抖动、empty / error 切换不闪烁。
- 检查微信 H5 工具条与底部安全区是否遮挡最后一张结果卡。
- 检查输入法弹起、收起时搜索框位置稳定。
- 检查浏览器 console 是否有关键运行时错误。

验收：

- 保留截图或文字验收记录。
- 关键路径无横向滚动、遮挡、不可读文本或运行时错误。
- 搜索页观感仍符合 `docs/design/search/ui-spec.md` 暖色校园美食社区风格，没有偏离为后台页或深色科技风。
- 本地 `/search` 返回 200。

### Phase 7：测试环境搜索接口联调（后端契约稳定后）

目标：把本地 mock route 切换到测试环境真实搜索接口，同时保持搜索体验不回退。

**Apifox `GET /api/v1/search` 字段对齐清单（以返回样例为准，并已用测试环境实接口校对）：**

> 前端类型与 adapter 字段映射以 Apifox 的两份 examples 为准，不依赖 schema 段落；schema 的不完整不影响联调。下方"实测"部分基于 `http://192.168.10.7:9090/api/v1/search` 在 2026-05-28 的返回。

**测试环境实测结果（与 Apifox example 的差异）：**

- `tab=shop` 实际返回比 example 少两个字段：**`school_name` 缺失**、**`distance` 缺失（即使在请求中传了 `lat`/`lng`）**；`category` 实际为空字符串而非可读值（example 给 "食堂"/"超市"）。其余字段 `id / name / shop_scope / internal_shop_type(_name) / address / location_note / avg_score / effective_review_count / avg_price` 与 example 一致。
- `tab=review` 用真实存在于评价中的关键词（"食堂"/"豆浆"/"超市"）已经能命中数据。实接口 `review_tab.list[]` 实际下发字段：`id`、`shop_name`、`author_nickname`、`content_summary`、`overall_score`、`cover_image`（**所有测试数据都是空字符串**）、`created_at`、`like_count`、`dislike_count`、`comment_count`、`view_count`、`verified_status`、`comments[]`。**比 Apifox example "2" 少：`distance`（即使传 lat/lng 也没下发）、`hot_score_version`。** Apifox example 用 `keyword="川菜"` 是预设示例，不在测试数据中，因此搜索 "川菜" 返回空属于"测试数据不匹配"，而非接口异常。
- 搜索接口 `review_tab.list[]` 与首页信息流 `/api/v1/reviews/` 同一条评价相比，**搜索接口字段更少**：首页有 `avg_price`（如 15）、`tags: [{id,name}]`、`taste_score / price_score / environment_score / service_score`、完整 `shop: {id,name,address}`、`user: {id,nickname}` 和 `user_reaction`，而搜索只给扁平 `shop_name / author_nickname` 与 `overall_score`。需要后端把搜索结果对齐首页字段，至少补上 `avg_price`（对应 UI 的「¥/人」）与 `tags[]`（对应 UI 关键标签）。
- `keyword` 为空时返回 `HTTP 400` + `{ code: 400, message: "参数错误" }`，**响应体没有 `data` 字段**。adapter 必须把"`data` 缺失"归一为 `http` 错（不是 `shape` 错），并把 `message` 文案直接透传到 UI。
- 正常成功路径 envelope `{ code: 200, message: "成功", data }` 与 Apifox example 完全一致。

**请求端（无需后端改动）：**

- `keyword: string` 必填；`tab: 'review' | 'shop'`（默认 `review`）；`page: int`（默认 1）；`size: int`（默认 20，前端裁剪到 ≤ 20）；`lat: string` / `lng: string`（按 `toFixed(6)` 序列化，example 为 `"35.295249"` / `"113.947285"`）；`tag_ids: int[]` 前端不传。
- 接口无 `sort` / `order`，与"统一一种排序"一致。

**响应端（基于 examples）的字段使用约定：**

- 响应 envelope：`{ code: 200, message: "成功", data }`。前端 adapter 按 `code === 200` 判断成功，归一 `code` 非 200 为 `http` 错误。
- `data.keyword: string`、`data.shop_tab?` / `data.review_tab?`，分页字段 `{ list, total, page, size, total_page }`。
- `data.shop_tab.list[]` 可用字段：`id`、`name`、`shop_scope: int`、`school_name`、`internal_shop_type: int`、`internal_shop_type_name`、`category`、`address`、`location_note`、`avg_score: number`、`effective_review_count: int`、`avg_price: number | null`、`distance: int`（米）。
- `data.review_tab.list[]` 可用字段：`id`、`shop_name`、`author_nickname`、`content_summary`、`overall_score: number`、`cover_image: string`、`created_at: string`、`like_count`、`dislike_count`、`comment_count`、`view_count`、`verified_status: int`、`distance: int`。`comments[]` 与 `hot_score_version` adapter 层直接丢弃，不放进前端类型。

**待与后端确认的字段缺口（按精简卡片重列）：**

> 前端已经精简过卡片：店铺卡不展示「所属学校 / 校内类型 / 经营品类 / 店铺范围」，帖子卡搜索场景不展示距离 / 踩 / 浏览量。下表只列当前卡片**实际渲染**所需的字段。

`review_tab.list[]` 后端要补的字段：

| UI 字段 | 现状 | 后端要补 |
|---|---|---|
| 店铺缩略图 `storeThumb` | 接口无 | 新增 `store_thumb: string` |
| 店铺品类 `storeType`（"学校食堂 · 中式快餐"）| 接口无 | 新增 `store_type: string` |
| 人均 `pricePerPerson` | 接口无 | 新增 `avg_price: number \| null` |
| 食物图 `images[]`（0-3 张）| 仅 `cover_image: string`（实测全空串）| 改为 `images: string[]` |
| 作者头像 `author.avatar` | 接口无 | 新增 `author_avatar: string` |
| 关键标签 `keyTags[]` | 接口无 | 新增 `tags: [{id, name}]`（与首页 `/api/v1/reviews/` 一致） |
| 已验证标识 `verified` | 给的是 `verified_status: int` | 保持 int，由前端 adapter 映射；后端在 Apifox 描述里写明枚举语义（如 0/1/2 各表示什么） |

`shop_tab.list[]` 后端要补的字段：

| UI 字段 | 现状 | 后端要补 |
|---|---|---|
| 店铺缩略图 `thumb` | 接口无 | 新增 `cover_image: string` |
| 关键标签 `keyTags[]` | 接口无 | 新增 `tags: [{id, name}]`（与首页 `/api/v1/reviews/` 一致） |
| 人均 `pricePerPerson` | `avg_price: number \| null` | 已有，adapter 处理 null → 兜底字符串 |

**后端可以不下发的字段（前端已不渲染）：**

- `review_tab.list[]`：`distance`（搜索 `showDistance=false`）、`dislike_count`、`view_count`、`comments[]`、`hot_score_version`
- `shop_tab.list[]`：`school_name`、`category`、`shop_scope`、`internal_shop_type` / `internal_shop_type_name`

**前端 adapter 必做的转换：见 Phase 3「adapter 必做的 8 条转换」段。**

**纯前端处理项（不需后端配合）：**

- `tab` 命名前后端不同（`review`/`shop` vs `posts`/`shops`）：adapter 内做双向映射。
- `lat` / `lng` 任一非法（`NaN` / `Infinity`）时同时丢弃两者，避免后端按残缺坐标计算距离。
- 接口 `code` 字段在 schema 上是 `integer` 无范围；adapter 仍按 `code === 200` 判成功，其他归 `http` 错。

**联调步骤：**

- 与后端确认上述两张表的字段缺口；contract 稳定后更新 `src/types/search.ts` 与 `src/libs/api/search.ts` 字段映射。
- 测试环境评价数据已有 3 条，可用"食堂 / 豆浆 / 超市"命中；端到端联调前请后端再补几条带 `cover_image` 实图与 `tags[]` 的真实数据。
- 在 dev / 测试环境下切真接口；mock route 默认路径下线，仅作为本地开发兜底保留。
- 联调真实 loading / empty / error / 分页耗尽 / 接口失败重试 / Tab 切换 / 距离与 `lat`/`lng` 透传。

验收：

- `pnpm run lint`
- `pnpm run check:types`
- `pnpm run test`
- 测试环境完成搜索首屏、Tab 切换、触底加载、空态 / 错误态、接口失败重试验证。

## 当前优先级

当前优先推进 Phase 3 / Phase 4 / Phase 5：在 mock route 与 adapter 落地后，把页面数据流接到 adapter，并完成单元 + 属性测试。Phase 7 阻塞在后端拉齐上述 6 条字段；阻塞期间前端继续在 mock 层模拟双 Tab 数据，不在 UI 层做假数据兜底。
