---
title: 搜索模块阶段计划
status: completed
owner: frontend
scope: plans
updated: 2026-05-29
---

# 搜索模块阶段计划

本文记录前台搜索模块的当前完成度、需求边界、阶段任务、接口对齐清单和待解决问题。搜索入口为 `/search`，由首页顶部搜索框承接进入；页面实现位于 `src/app/(main)/search/page.tsx` 与 `src/app/(main)/search/_components/`，真实数据 adapter 位于 `src/libs/api/search.ts`。搜索模块只承担前端 UI、状态机和参数透传，召回、排序、纠错、距离计算由后端负责；UI 已按"移除筛选 Tab、统一一种排序"的方向收敛为「帖子 / 店铺」二选一切换，默认选中「帖子」。

> **接口实测结论（2026-05-29）**：搜索接口 `GET /api/v1/search` 已对真实测试环境 `http://192.168.10.7:9090` 实测**连通可用**（`code:200`）。相比 2026-05-28 的实测，后端已把 `review_tab.list[]` **对齐到首页信息流 `/api/v1/reviews/` 的嵌套结构**（含 `user` / `shop{id,name,address}` / `content` / `avg_price` / `tags[]`），**Phase 7 此前的主要字段缺口已被后端补齐**；`shop_tab.list[]` 同时被精简为前端实际渲染所需的最小字段。据此本模块已**直接接入真实接口**：adapter 复用首页 review mapper，页面数据流接线完成，UI 与原 mock 完全一致。2026-05-29 已补齐分页 / 触底加载更多、搜索模块回归测试与移动端视口验收，本阶段计划已完成；剩余仅图片 / 标签等后端数据增强与项目级非搜索 baseline 清理。

## 当前完成度

已完成的前端实现：

- `/search` 路由已接入真实接口。私有组件集中在 `src/app/(main)/search/_components/`：`SearchHeader.tsx`（搜索输入 + 清空 + 取消）、`SearchResultNav.tsx`（仅「帖子 / 店铺」两项切换）、`SearchSuggestions.tsx`（最近搜索）、`SearchStates.tsx`（loading 骨架 / empty / error）、`ShopResultCard.tsx`（店铺卡：店名 / 缩略图 / 评分 / 人均 / 评价数 / 位置）。
- 数据 adapter `src/libs/api/search.ts` 已落地：`getSearchResults({ keyword, tab })` 请求 `GET /api/v1/search?keyword&tab&page=1&size=20`，返回判别联合 `SearchResults`（`tab: 'review'` → `ReviewFeedItem[]`；`tab: 'shop'` → `SearchShopResult[]`），均带 `HomePagination`。
- adapter **复用首页 review 管线**：从 `src/libs/api/home.ts` 复用并导出 `BackendReviewItem` / `BackendReviewListPayload` / `isBackendReviewListData` / `mapBackendReviewToFeedItem` / `mapBackendPagination`，搜索 review 结果不再重复实现校验与映射；店铺侧另有独立的 `isBackendSearchShopTab` / `mapSearchShopItem`。
- 页面数据流接线完成：提交关键词、切换 Tab、重试均走真实请求，用 `requestIdRef` 做单飞（旧请求结果丢弃），五态（`suggestions / loading / normal / empty / error`）互斥；UI 结构、卡片、骨架、空 / 错误态与接入前 mock **完全一致**，只是数据来源换成真实接口。
- 分页 / 触底加载更多已完成：adapter 支持 `page` / `pageSize`；页面用 `IntersectionObserver` 触底加载当前 Tab 下一页，追加结果列表；下一页失败时只展示底部重试，不切全页错误态，不推进旧分页；耗尽后展示到底文案。
- 搜索帖子卡复用 `HomeReviewCard` 并以 `showDistance={false}` 不展示距离行；店铺卡用 `ShopResultCard`。
- 类型契约集中在 `src/types/search.ts`：`SearchResultType: 'posts' | 'shops'` / `SearchStatus` / `SearchShopResult`；已删除不再使用的 `SearchPostResult`（review 结果直接用 `ReviewFeedItem`，不再剥离字段）。
- 搜索模块所有用户可见中文统一走 `appCopy.searchPage`：输入占位、最近搜索、二 Tab 文案、空态 / 错误态 / 重试按钮文案。
- 最近搜索已从 mock 占位改为客户端本地历史：`src/app/(main)/search/search-history.ts` 负责 localStorage 读取、去重、裁剪与异常兜底；原 `src/content/mock/search.ts`、`searchRecentHistory`、`searchPostsResult` / `searchShopsResult` / `toSearchPostResult` 与 mock 状态机 `search-state.ts`(.test) 已删除。
- adapter 单元测试 `src/libs/api/search.test.ts` 已新增：覆盖 review / shop 两 Tab 映射、分页参数、空列表、`avg_price=null` 兜底、`code !== 200`、tab 负载缺失、fetch 异常归一。
- 搜索分页 helper 单元测试 `src/app/(main)/search/search-pagination.test.ts` 已新增：覆盖追加不变异、下一页页码、自动触底守卫。
- 搜索模块内用户可见中文硬编码已清零（`rg "[\u4e00-\u9fff]" src/app/(main)/search --glob "*.tsx" --glob "*.ts"` 无命中）。
- `pnpm run check:types` 与 `pnpm run test` 已通过；本次相关文件的定向 `pnpm exec ultracite check --type-aware --type-check ...` 已通过。

## 后续增强项

本阶段计划已完成。以下仅为后续增强或项目级 baseline，不阻塞搜索模块当前交付：

- 后端图片 / 标签增强：review / shop 结果暂无稳定真实图片，当前继续使用占位图；后端补 `cover_image` / `images[]` / `author_avatar` / `shop tags[]` 后可去占位或扩展卡片。
- 真实后端数据验收：本地 dev 代理在当前环境下搜索请求返回过 `502 Bad Gateway`，页面错误态可用；正常态 / 分页 / Tab 切换用 Playwright mock 搜索接口完成验收。
- 项目级质量 baseline：`pnpm run lint` 仍被 49 个非搜索文件格式问题挡住；`pnpm run check:deps` 仍被 notifications / amap / publish / client 等非搜索未用导出挡住。本次相关文件的定向 ultracite 检查已过，搜索 adapter 本次新增未用导出已清掉。
- 可选优化：`lat` / `lng` 透传（当前未传——搜索 review 不展示距离、`shop_tab` 也不返回 `distance`，暂无消费方）；旧 Tab 列表缓存避免回切重载；fast-check 属性测试覆盖参数边界。

与原计划的取舍差异（已落地，记录在案）：

- **未建本地 mock route `src/app/api/search/route.ts`**：真实接口已连通可用，直接经现有 `/api/backend/[...path]` 代理走真接口；不再引入本地 mock route 作为兜底，减少一层假数据。
- **错误归一简化为两类**：复用 `getBackendJson` 后，`code !== 200` 归 `unknown`、`data` 缺失 / 形状不符 / fetch 异常归 `network_error`，与首页 adapter 一致；不再单列 `http` / `shape` / `empty` 四类。
- **`SearchQuery` 收敛为 `{ keyword, tab }`**：`page` / `size` 在 adapter 内固定为 1 / 20；待 Phase 4 做分页时再外提。

明确不属于搜索模块的能力：

- 拼音 / 错别字纠正、自动补全、热搜词、复杂多级排序（评分 / 距离 / 时间 / 热度切换）、地图视图、收藏店铺、关注用户。
- 搜索召回算法、排序权重、距离计算、学校归属维护、敏感词过滤、广告与营销弹窗。
- 后台管理端搜索分析、搜索词统计、搜索运营配置。
- 桌面端独立布局、英文占位文案、登录拦截（搜索页本身不拦截游客，登录引导由具体目标页或互动组件触发）。
- 不在请求中传 `schoolId` / `school_id`、`sort` / `order`、`tag_ids`（统一排序由服务端默认；筛选 Tab 已移除）。

## 设计风格约束

搜索模块后续修改必须延续现有食友移动端设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/search/ui-spec.md` 和参考图优先，其次是 `DESIGN.md` 与 `src/styles/global.css` 中的 ShiYou token。
- 保持暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角搜索框、轻插画氛围、真实食物 / 店铺图片、可信评价语气。搜索页信息密度可高于首页，但不得退化为冷色后台或通用 SaaS 列表。
- 样式优先使用 `bg-sy-*`、`text-sy-*`、`border-sy-*`、`rounded-sy-*`、`shadow-sy-*` token；不引入随机 hex 色、重阴影、玻璃拟态、深色科技风或大面积复杂渐变。
- `antd-mobile` 只承接 PullToRefresh、Toast 等移动端交互能力；二 Tab 切换、卡片、骨架屏、空 / 错误态继续按现有自定义组件风格实现。
- 结果类型切换始终只展示「帖子 / 店铺」两项；选中项用粉色文字 + 短下划线；不得引入第三项 Tab，不得引入"全部"作为默认态。

## 阶段计划

### Phase 0：规格与模块边界对齐（已完成）

目标：把搜索作为完整前台模块规划，明确边界与不做事项。

- 核对 `docs/design/search/ui-spec.md`，确认顶部搜索输入区、最近搜索、二 Tab 切换、帖子卡、店铺卡和五态反馈。
- 明确搜索 Tab 仅「帖子」「店铺」两项，默认「帖子」；禁止"全部"Tab。
- 明确前端不实现召回、排序、纠错、距离计算与学校归属。

验收：UI spec 含完整结构 / 状态 / 交互；本计划「不属于搜索模块的能力」与 spec `Negative constraints` 一致。

### Phase 1：搜索静态结构与视觉骨架（已完成）

目标：让搜索页具备可浏览的移动 H5 主界面。

- 建立 `page.tsx` 入口与 `_components/` 私有组件目录；实现搜索输入区、最近搜索、二 Tab、帖子卡、店铺卡、loading / empty / error。
- 按 UI spec 对齐移动端单列布局、卡片间距、图片比例、底部安全区。

验收：`/search` 首屏可见核心结构；360px-430px 无横向滚动、二 Tab 不溢出、长关键词单行截断。

### Phase 2：状态机与交互闭环（已完成）

目标：搜索页关键交互可闭环。

- 状态字段 `keyword` / `resultType` / `status` 五态互斥；关键词为空 / 仅空格不发请求、保持 `suggestions`。
- 提交关键词默认进 `posts`；切换 Tab 不丢 keyword；最近搜索点选等价于提交；可一键清空最近搜索。
- 错误态不退化为空态。

验收：五态可相互隔离；切 Tab 不丢 keyword；空关键词不发请求。

### Phase 3：搜索数据边界与真实接口契约（已完成）

目标：页面组件与 mock 解耦，通过 adapter 接入真实接口。

已落地：

- 类型契约（`src/types/search.ts`）：保留 `SearchResultType` / `SearchStatus` / `SearchShopResult`；删除 `SearchPostResult`（review 结果直接复用 `ReviewFeedItem`）。
- adapter（`src/libs/api/search.ts`）：
  - 请求 `GET /api/v1/search`，参数 `keyword` / `tab`（`posts → review`、`shops → shop`）/ `page=1` / `size=20`；不传 `sort` / `tag_ids` / `schoolId`。
  - 复用 `getBackendJson` HTTP 客户端，不新建客户端。
  - review 结果复用首页 `isBackendReviewListData` + `mapBackendReviewToFeedItem` + `mapBackendPagination`；店铺结果用本模块 `isBackendSearchShopTab` + `mapSearchShopItem`（`id → String`、`avg_price: number|null → pricePerPerson: string`，null 兜底空串）。
  - 错误归一：`code !== 200 → { ok:false, error:{ code:'unknown', message } }`；`data` 为 null / tab 负载形状不符 / fetch 异常 → `network_error`，不抛出。
- 单元测试 `src/libs/api/search.test.ts` 覆盖上述映射与错误归一。

与原计划差异：未建本地 mock route（真接口已可用）；错误归一简化为两类；`SearchQuery` 收敛为 `{ keyword, tab }`。

验收：

- ✅ adapter 请求不含 `sort` / `tag_ids` / `schoolId` / `school_id`。
- ✅ adapter 在 `code≠200` / `data` 缺失 / 形状不符 / fetch 异常时返回稳定 fallback，不抛出。
- ✅ `pnpm run check:types` 通过。

### Phase 4：搜索结果加载、分页与状态切换（已完成）

目标：加载语义完整，关键词重提交、Tab 切换、加载更多、错误重试互不干扰。

已完成：

- 提交关键词触发 `tab=review` 首页 → loading → normal / empty / error。
- 同关键词重复提交 / 切 Tab 通过 `requestIdRef` 单飞，旧请求结果丢弃。
- 切换 Tab 触发当前 keyword 下该 Tab 请求，保留 keyword 与最近搜索。
- 「重新搜索」按钮在 `error` 态下以当前 keyword + 当前 Tab 重发，不切 Tab。
- 关键词为空 / 仅空格不发请求，切回 `suggestions`。
- 触底加载更多：当前 Tab 使用 `IntersectionObserver` 加载 `pagination.page + 1`，成功后 append；失败只显示底部重试并保留旧列表 / 旧分页；耗尽后展示到底态。
- 暴露稳定 `data-testid`：`search-feed-loading` / `search-feed-empty` / `search-feed-error` / `search-feed-retry` / `search-feed-pagination-*`。
- 旧 Tab 列表 / 分页缓存以避免回切重载暂不做，作为可选优化保留。

验收：

- ✅ 提交、切 Tab、清空、重试可在 dev server 手动验证；旧请求结果不覆盖新关键词结果。
- ✅ 加载更多失败后不推进旧分页；底部重试可重新请求当前下一页。

### Phase 5：状态、文案与可维护性收尾（已完成）

目标：搜索模块达到可维护、可回归状态。

已完成：

- 用户可见中文走 `appCopy.searchPage`，无散落字面量。
- 清理本次引入 / 遗留的死代码：删除 `searchPostsResult` / `searchShopsResult` / `toSearchPostResult` / `SearchPostResult` 与 `search-state.ts`(.test)。
- 新增 `src/libs/api/search.test.ts`（映射 + 分页参数 + 错误归一）与 `src/app/(main)/search/search-pagination.test.ts`（分页 helper）。
- 可选：fast-check 属性测试覆盖 `keyword` / `page` / `size` 边界；页面级单飞 / 翻页回滚测试可在后续引入浏览器测试环境时补。
- 不再适用：`src/app/api/search/route.test.ts`（未建 mock route）。

验收：

- ✅ `pnpm run check:types` 通过。
- ✅ `pnpm run test` 通过。
- ✅ 本次相关文件定向 `pnpm exec ultracite check --type-aware --type-check ...` 通过。
- ⚠️ `pnpm run lint` 未全绿，阻塞为 49 个非搜索文件格式 baseline。
- ⚠️ `pnpm run check:deps` 未全绿，阻塞为 notifications / amap / publish / client 等非搜索未用导出 baseline。
- ✅ `rg "[\u4e00-\u9fff]" src/app/(main)/search --glob "*.tsx" --glob "*.ts"` 无命中，搜索模块文案已收口到 `appCopy.searchPage`。

### Phase 6：移动 H5 真机验收（已完成）

目标：确认搜索页在真实移动端约束下可用。

- 检查 360px / 390px / 430px 视口下二 Tab 不溢出、长关键词截断、最近搜索清空确认。
- 检查 loading 骨架不抖动、empty / error 切换不闪烁。
- 检查微信 H5 工具条与底部安全区是否遮挡最后一张结果卡；输入法弹起 / 收起搜索框位置稳定。
- 检查 console 无关键运行时错误。

验收：

- ✅ 本地 `/search` 返回 200（已有 dev server：`http://localhost:3000/search`）。
- ✅ Playwright mock 搜索接口验收 360px / 390px / 430px：帖子首屏、触底加载第二页、到底态、店铺 Tab 切换均可用；三个视口 `documentElement.scrollWidth > innerWidth` 均为 `false`。
- ✅ 移动端验收截图作为临时 Playwright 产物生成后已清理，不入库保留。
- ✅ mock 验收轮 console error 为 0；真实代理不可用时可进入错误态。

### Phase 7：测试环境搜索接口联调（核心字段已对齐，剩余增强）

目标：保持搜索体验不回退的前提下，跟进剩余字段增强。

**核心契约已对齐（2026-05-29 实测，原主要阻塞已解除）：**

- `review_tab.list[]` 已对齐首页信息流嵌套结构，adapter 直接复用首页 mapper（见接口清单）。
- `shop_tab.list[]` 已精简为前端实际渲染字段。

**剩余可选增强（不阻塞当前展示，前端已用占位兜底）：**

- review / shop 结果暂无可用图片：店铺缩略图、评价食物图、作者头像均使用与首页一致的默认占位图，`images` 为空。后端补 `store_thumb` / `images[]` / `author_avatar`（review）与 `cover_image`（shop）后可去占位。
- `shop_tab` 暂无 `tags[]`（关键标签）与 `category`（店铺品类行）；如需在店铺卡展示再请后端补 `tags: [{id,name}]`。
- `review_tab` 的 `created_at` 实测为相对时间字符串（如 `"13小时前"`），adapter 原样透传可直接显示；若后端改回 ISO 时间串，首页 `formatPublishedAt` 也能兼容。
- `verified_status: int` 由前端 adapter 映射（`>= 2` 视为已验证消费），阈值集中定义，不在 UI 用魔法数字；后端在 Apifox 写明枚举语义后可校准。

**联调步骤：**

- 端到端联调 loading / empty / error / Tab 切换 / 接口失败重试；分页落地后联调触底加载与耗尽态。
- 测试库种子数据较少且为武汉大学数据：命中词如 `食堂` / `大学` / `餐` / `店`；多数词返回空属"测试数据不匹配"而非接口异常，端到端验收前请后端补几条带真实图片与 `tags[]` 的数据。

验收：`pnpm run lint` / `pnpm run check:types` / `pnpm run test`；测试环境完成搜索首屏、Tab 切换、空 / 错误态、接口失败重试验证。

## 接口清单与格式参数

后端统一响应 envelope：`{ "code": 200, "message": "成功", "data": ... }`。`GET /api/v1/search` 实测无需鉴权（`security: []`）。下列为 2026-05-29 对 `http://192.168.10.7:9090` 实测结果。

### `GET /api/v1/search` — 搜索

- Query 参数：

  | 参数 | 位置 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- | --- |
  | `keyword` | query | string | 是 | 搜索关键词，示例 `北大` |
  | `tab` | query | string | 否 | `review`（默认）/ `shop` |
  | `page` | query | integer | 否 | 页码，默认 1 |
  | `size` | query | integer | 否 | 每页条数，默认 20 |
  | `tag_ids` | query | integer[] | 否 | 前端不传 |
  | `lat` / `lng` | query | string | 否 | 坐标；前端当前不传 |

- 成功 envelope：`{ "code": 200, "message": "成功", "data": { keyword, review_tab? | shop_tab? } }`，分页字段 `{ list, total, page, size, total_page }`。

- **`data.review_tab.list[]`（2026-05-29 实测，已对齐首页 `/api/v1/reviews/` 嵌套结构）：**

  | 字段 | 类型 | adapter 处理 |
  | --- | --- | --- |
  | `id` | integer | `String(id)` |
  | `user` | `{ id, nickname }` \| null | null → 匿名食友（首页 mapper） |
  | `shop` | `{ id, name, address }` | `storeName = shop.name`；无 `category` → `storeType` 兜底「校园美食」、分类归 `off-campus-shop` |
  | `content` | string | `body` |
  | `overall_score` | number | `rating` |
  | `avg_price` | number | `pricePerPerson = String(avg_price)` |
  | `cover_image` | string | 当前不消费（统一占位图、`images: []`） |
  | `tags` | `[{id,name}]` | `keyTags = tags.map(name)`（UI `slice(0,2)`） |
  | `verified_status` | integer | `verified = verified_status >= 2` |
  | `like_count` / `comment_count` | integer | 透传 |
  | `created_at` | string | 相对时间串（如 `13小时前`），首页 `formatPublishedAt` 原样透传 |

  > 与 2026-05-28 实测的扁平结构（`shop_name` / `author_nickname` / `content_summary` / `dislike_count` / `view_count`）相比，后端已改为嵌套结构并补上 `avg_price` / `tags[]`，正是上一版 Phase 7「待与后端确认的字段缺口」所要的对齐结果。Apifox `_api_v1_search.json` 的 schema/example 仍是旧扁平版，以实测为准。

- **`data.shop_tab.list[]`（2026-05-29 实测，已精简）：**

  | 字段 | 类型 | adapter 处理 |
  | --- | --- | --- |
  | `id` | integer | `String(id)` |
  | `name` | string | `name` |
  | `address` | string | `location` |
  | `avg_score` | number | `rating` |
  | `effective_review_count` | integer | `reviewCount` |
  | `avg_price` | number \| null | `pricePerPerson`，null → 空串 |

  > 相比 Apifox example 与 2026-05-28 实测，`shop_tab` 不再返回 `shop_scope` / `school_name` / `internal_shop_type(_name)` / `category` / `location_note` / `distance`，与前端已精简的店铺卡一致；缩略图 `thumb` 用默认占位图。

- 实测命中情况：测试库为武汉大学种子数据且条数少。`食堂`（review 2 / shop 5）、`大学`（review 2）、`餐`、`店` 可命中；`川菜` / `北京` / `新乡` 等返回空属测试数据不匹配，非接口异常。

## 待解决问题清单

| 编号 | 问题 | 影响 | 建议 |
| --- | --- | --- | --- |
| S1 | ~~`review_tab` 字段比首页少（无 `avg_price` / `tags`）、为扁平结构~~ **（已解决）** 2026-05-29 实测后端已对齐首页嵌套结构并补 `avg_price` / `tags[]` | — | adapter 复用首页 mapper |
| S2 | review / shop 结果均无可用图片（`cover_image` 等为空 / 缺失） | 缩略图、食物图、头像走默认占位图 | 可接受；后端补真实图片字段后去占位（Phase 7 增强） |
| S3 | `shop_tab` 无 `tags[]` / `category` | 店铺卡不展示关键标签 / 品类 | 当前卡片已不渲染该行；如需展示请后端补 `tags` |
| S4 | `review_tab.created_at` 为相对时间串（`13小时前`），与首页 ISO 串不同 | 低 | adapter 原样透传可显示；后端改 ISO 也兼容 |
| S5 | Apifox `_api_v1_search.json` schema/example 仍是旧扁平版，与实测不一致 | 误导后续接入 | 知会后端更新 Apifox，以实测为准 |
| S6 | 分页 / 触底加载更多未实现，仅取首页 20 条 | 结果多于 20 时无法翻页 | Phase 4 接线 `IntersectionObserver` + `pagination` |
| S7 | 测试库种子数据少且为武汉大学数据 | 多数关键词搜不到、不利端到端验收 | 请后端补带真实图片 / `tags[]` 的多样数据 |
| S8 | `lat` / `lng` 当前不透传 | 搜索无距离信息 | 搜索 review 不展示距离、shop 也不返回 distance，暂无消费方；如未来要展示距离再透传 |

## 执行记录（2026-05-29）

- 实测 `GET http://192.168.10.7:9090/api/v1/search`：`code:200` 可用；`tab` 默认 `review`、`tab=shop` 返回 `shop_tab`；分页字段齐全。
- 发现并记录契约变化：`review_tab.list[]` 已由 2026-05-28 的扁平结构改为**对齐首页 `/api/v1/reviews/` 的嵌套结构**（`user` / `shop{id,name,address}` / `content` / `avg_price` / `tags[]` / `verified_status` / `like_count` / `comment_count` / `created_at`，`created_at` 为相对时间串）；`shop_tab.list[]` 精简为 `id` / `name` / `address` / `avg_score` / `effective_review_count` / `avg_price`。上一版 Phase 7 的主要字段缺口（S1）由此关闭。
- 据此**直接接入真实接口**，不再建本地 mock route：
  - `src/libs/api/home.ts`：导出 `BackendReviewItem` / `BackendReviewListPayload` / `isBackendReviewListData` / `mapBackendReviewToFeedItem` / `mapBackendPagination`（`mapBackendPagination` 参数放宽为结构化类型），供搜索复用。
  - 新增 `src/libs/api/search.ts`：`getSearchResults({ keyword, tab })`，review 复用首页 mapper、shop 独立映射，两类错误归一。
  - 重写 `src/app/(main)/search/page.tsx`：去掉 mock 定时器状态机，改真实请求 + `requestIdRef` 单飞，UI / 五态与原 mock 完全一致。
  - `src/types/search.ts`：删除 `SearchPostResult` 及其对 `./home` 的依赖。
  - `src/app/(main)/search/search-history.ts`：管理最近搜索本地历史，负责 localStorage 持久化、去重、裁剪与异常兜底；删除原 `src/content/mock/search.ts` 的硬编码最近搜索占位。
  - 删除 `src/app/(main)/search/search-state.ts` 与 `search-state.test.ts`（mock 状态机不再需要）。
  - 新增 `src/libs/api/search.test.ts`：review / shop 映射、空列表、`avg_price=null`、`code≠200`、tab 负载缺失、fetch 异常。
- 质量门：`pnpm run check:types` 通过；`pnpm run lint` / `pnpm run check:deps` / `pnpm run test` 本轮未重跑（待补）。
- 本轮未实现分页 / 触底加载更多（Phase 4 剩余项）与移动端真机验收（Phase 6）。

## 执行记录（2026-05-29，分页与验收收尾）

- 分页接线完成：
  - `src/libs/api/search.ts`：`SearchQuery` 支持 `page` / `pageSize`，默认仍为 `1 / 20`，并继续不传 `sort` / `tag_ids` / `schoolId`。
  - `src/app/(main)/search/search-pagination.ts`：新增分页 helper，集中处理 append、下一页页码与自动触底守卫。
  - `src/app/(main)/search/page.tsx`：新增 `IntersectionObserver` sentinel，触底加载当前 Tab 下一页；失败只保留旧列表 / 旧分页并显示底部重试；耗尽后显示到底态。
  - `src/app/(main)/search/_components/SearchStates.tsx`：补稳定 `data-testid` 与分页底部状态。
  - `src/app/(main)/search/_components/ShopResultCard.tsx`：店铺卡文案收口到 `appCopy.searchPage.shopCard`。
- 测试与检查：
  - 先新增失败测试：`src/libs/api/search.test.ts` 覆盖自定义分页参数；`src/app/(main)/search/search-pagination.test.ts` 覆盖 append / 下一页 / 自动触底守卫。
  - `pnpm run check:types` 通过。
  - `pnpm run test` 通过（35 files / 217 tests）。
  - 本次相关文件定向 `pnpm exec ultracite check --type-aware --type-check ...` 通过。
  - `pnpm run lint` 仍失败于 49 个非搜索文件格式 baseline；`pnpm run check:deps` 仍失败于 notifications / amap / publish / client 等非搜索未用导出 baseline，本次不清理无关范围。
- 移动端验收：
  - 已有 dev server：`http://localhost:3000/search` 返回 200。
  - Playwright mock 搜索接口完成 360px / 390px / 430px 验收：帖子分页、触底到底态、店铺 Tab 切换均可用；三个宽度无横向溢出；mock 验收 console error 为 0。
  - 移动端验收截图作为临时 Playwright 产物生成后已清理，不入库保留。

## 当前优先级

核心搜索已接入真实接口并与首页同构展示，分页 / 触底加载、文案收口、测试与移动端验收已完成。下一步只建议处理两类非阻塞事项：后端补真实图片 / 标签数据后去占位；另开项目级清理任务处理当前非搜索 `lint` / `check:deps` baseline。
