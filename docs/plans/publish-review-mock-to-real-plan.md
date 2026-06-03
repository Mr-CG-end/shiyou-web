# 发布评价模块：mock → 真实接口 迁移计划（修订版）

> 本文档为自包含实施计划，供执行 AI 直接落地。背景见 `docs/plans/publish-review-ui-implementation-review-2026-05-22.md` 与设计稿 `docs/design/publish-review/`。

## Context（背景）

`src/app/(main)/publish/` 的发布评价模块当前是**纯前端 mock 流程**：店铺目录、搜索、提交、凭证上传全部是本地假数据 / `setTimeout`，仅图片上传 (`uploadReviewImage`) 已接真实接口。本计划把整条流程迁到真实后端，并按用户 6 条要求 + 4 个决策结论改造表单与接口契约。API 客户端风格参照 `src/libs/api/search.ts`、`store-detail.ts`、`account.ts`（统一 `AuthApiResult` 信封 + 类型守卫 mapper）。

## 决策结论（已与用户确认）

1. **评分维度固定 4 项**：口味 `taste_score` / 性价比 `price_score` / 环境 `environment_score` / 服务 `service_score`，删除动态 `getRatingDimensions` 逻辑（出餐速度/包装/配送/卫生 无接口字段，弃用）。
2. **标签**：用 `GET /api/v1/web/tags/applicable`（按店铺类型随机推荐 + 「换一批」），提交真实 `tag_ids`。
3. **菜品类别**：用 `GET /api/v1/web/dish-categories`，提交真实 `dish_category_ids`。
4. **「最近发布过」直接移除**（无接口支持）。
5. **建店地址 + 经纬度**：校内/校外都走地图选点；**位置说明 (`locationNote`) 独立输入、不被地图覆盖**。
6. **学校选择**用 `GET /api/v1/web/schools`；**经营品类**按用户图片硬编码下拉（12 项）。

## 接口契约速查（以 Apifox OAS 为准）

| 用途 | 方法/路径 | 关键字段 |
|---|---|---|
| 选店搜索 | `GET /api/v1/search?tab=shop&keyword=&shop_scope=1\|2&page=&size=` | 响应 `data.shop_tab.list[] = {id, name, address, avg_score, effective_review_count, avg_price}`。**无 scope/品类/缩略图** |
| 店铺详情 | `GET /api/v1/shop/detail/{id}` | `data = {shopScope(1校内2校外), internalShopType(1食堂2商业3摊位4其他), categories, address, locationNote, ...}` |
| 学校列表 | `GET /api/v1/web/schools` | 免登录，`data = [{id, name}]` |
| 推荐标签 | `GET /api/v1/web/tags/applicable?shopType=1..4&limit=&excludeIds=&sessionId=` | 免登录，`shopType` **必填**；返回标签项含 `{id, name, ...}`（见下「契约疑点」） |
| 菜品类别 | `GET /api/v1/web/dish-categories` | 免登录，`data = [{id, name}]` |
| 创建待确认店铺 | `POST /api/v1/web/shop/pending` | 见下「契约疑点」；返回 `data = {shopId, confirmStatus, statusName}` |
| 上传评价图片 | `POST /api/v1/reviews/upload/review-images` (multipart) | 字段 `images`，返回 `data.urls[]` |
| 上传凭证 | `POST /api/v1/reviews/upload/voucher` (multipart) | 字段 `voucher`，返回 `data.url` |
| 发布评价 | `POST /api/v1/reviews` | `{shop_id*, content*, taste_score, price_score, environment_score, service_score, avg_price, images[], tag_ids[], dish_category_ids[], voucher_url}`，返回 `data.reviewID` |

## 契约联调实测结论（2026-06，test 后端 192.168.10.7:9090，账号 13800000001）

> 以下原为「需后端确认」项，现已用真实接口实测敲定，代码已按实测口径落地。

1. **`/shop/pending` 学校字段：必须传 `schoolId`（整数），且不能传 `schoolName`。** 实测：只传 `schoolId` → 成功；只传 `schoolName` → `3001 学校不存在`；同时传两者 → 也 `3001`。即 OAS *example*（schoolId）对，*schema*（schoolName）错。`createPendingShop` 已改为只发 `schoolId`，`CreatePendingShopPayload` 删除 `schoolName`；draft 仍留 `schoolName` 仅供下拉显示。
2. **`/shop/pending` 经纬度**：校内/校外都地图选点都带 `longitude/latitude`，实测校外创建成功（shopId 52）、校内只带 schoolId+经纬度也成功（shopId 53/54）。
3. **`/web/tags/applicable` 返回扁平 `data.tags[]`**（实测；不是 schema 的分组对象），且**实际需要登录**（无 token → `10002`）。防御式 mapper 仍兼容两种形状，优先扁平。
4. **正文下限实测为 20 字**：12 字 → `400 ...Content failed on the 'min' tag`；20 字 → 成功。`PUBLISH_REVIEW_CONTENT_MIN` 已由 10 **改 20**，相关 copy（counter/minHint/missingContent/disabledHint/contentTooShort）同步改 20。
5. **重复评价：`code 3007`，message「7天内不能对该店铺重复发布评价」，窗口 7 天**（不是 30 天）。copy 已由「30 天」改「7 天」；`DUPLICATE_ERROR_KEYWORDS` 已对齐（含「重复/7天」）。当日建店上限错误码仍未触发到，保持关键词兜底。
6. **发布结果统一成功**（实测）：对**待确认店铺**（shopId 52，confirmStatus=0）提交评价也返回 `code 200, {reviewID}`，响应无待审核标志。→ `code===200` **一律进 `PublishSuccessScreen`**；`PublishPendingAuditScreen` 仅留 URL 预览态。`verified_status` 仅在 `GET /reviews/{id}` 详情（事后审核态）。

## 改动清单

### A. API 客户端层（`src/libs/api/`）

新建 `src/libs/api/publish-review.ts` 的补充函数 / 新建独立文件，复用 `client.ts` 的 `getBackendJson`/`postBackendJson`/`postBackendFormData`：

- 保留并复用现有 `uploadReviewImage(file)`（图片，已正确）。
- 新增 `uploadVoucher(file: File): Promise<AuthApiResult<string>>` —— 复用 `postBackendFormData`，字段名 `voucher`，取 `data.url`。仿 `uploadReviewImage` 写法。
- 新增 `submitReview(payload)` —— `postBackendJson('/api/v1/reviews', body)`，body 见上契约表；成功取 `data.reviewID`（注意大小写 `reviewID`）。区分网络错误 / 业务码非 200（透传 message，供重复/上限弹窗判定）。
- 新增 `createPendingShop(payload)` —— `postBackendJson('/api/v1/web/shop/pending', body)`，成功取 `data.shopId`。
- 新增 `getSchools()` —— `getBackendJson('/api/v1/web/schools')` → `{id,name}[]`。
- 新增 `getDishCategories()` —— `getBackendJson('/api/v1/web/dish-categories')` → `{id,name}[]`。
- 新增 `getApplicableTags({shopType, excludeIds?, limit?})` —— `getBackendJson('/api/v1/web/tags/applicable?...')`，防御式 mapper（见疑点3）→ `{id,name}[]`。
- 选店后拉详情：复用 `store-detail.ts` 的 `getStoreDetail(id)`（已返回 `shopScope`/`internalShopType`/`categories`/`locationNote`），用于补全店铺卡片并推导 `shopType`。

**店铺类型 `storeKind`（UI 单一固定字段，用户定义口径）与后端字段映射**：

| storeKind | 文案 | scope | `/shop/pending` shopScope | `/shop/pending` internalShopType | `/tags/applicable` shopType |
|---|---|---|---|---|---|
| 1 | 食堂档口 | 校内 | 1 | 1 | 1 |
| 2 | 校内店铺 | 校内 | 1 | 2 | 2 |
| 3 | 校外店铺 | 校外 | 2 | —（不传）| 4 |
| 4 | 外卖等等 | 校外 | 2 | —（不传）| 4 |

- 用户口径：前两项（1/2）校内、后两项（3/4）校外。scope（'in'/'out'）由 storeKind 派生。
- ⚠️ `校内店铺→internalShopType=2(商业店铺)` 与 `外卖→tags shopType=4` 为推断映射，**需后端确认**。
- 对【已有店铺】（从 `/shop/detail` 得 `shopScope`+`internalShopType`）推导 tags 的 `shopType`：校外(shopScope=2)→4；校内(shopScope=1) internalShopType 1→1 / 2→2 / 3→3(校内摊位) / 4→兜底2。
- 上述映射用纯函数实现并单测：`storeKindToScope` / `storeKindToShopScope` / `storeKindToInternalShopType` / `storeKindToTagsShopType` / `detailToTagsShopType(shopScope, internalShopType)`。

每个新增函数补对应单测（仿 `search.test.ts` / `publish-review.test.ts`：mock fetch，覆盖成功 / 业务码非200 / 格式异常）。

### B. 店铺搜索步骤（`PublishStoreSearchStep.tsx` + `PublishReviewClient.tsx`）

- 复用 `getSearchResults({tab:'shop', keyword, ...})`（requirement #1）。`shop_scope` 由 scope 筛选映射（in→1, out→2, all→不传）。
- 搜索结果列表从 mock `filterPublishStores`/`PUBLISH_STORE_DIRECTORY` 改为接口分页结果；`PublishStoreCard` 降级展示：名称 / 地址 / 评分 / 评价数（无缩略图占位、无距离、无校内外徽标 —— 接口无数据）。
- **移除「最近发布过」**：删 `recentSectionTitle` 区块、`PUBLISH_RECENT_STORES`、`recentlyReviewed` 字段（requirement #2 / 决策4）。
- 选店：`handleSelectStore` 改为异步 —— 先用 search item 占位进入主表单，再 `getStoreDetail(id)` 补全 scope/品类/locationNote + 推导 `shopType`（失败则降级，仍可提交，标签按兜底 shopType）。
- 加 loading / 空态 / 错误态（搜索请求中、无结果、请求失败）。

### C. 待确认店铺表单（`PublishPendingStoreStep.tsx` + `publish-location-state.ts`）

`PublishPendingStoreDraft` 类型改造（`publish-location-state.ts`）：
- `scope: PublishStoreScope` + `campusType?: string` → **合并为单一 `storeKind?: 1 | 2 | 3 | 4`**（店铺类型，见 §A 映射表）。其余代码需要 'in'/'out' 时改用 `storeKindToScope(storeKind)` 派生，不再直接存 scope。
- `university?: string` → `schoolName?: string`（+ 可选 `schoolId?: number`）
- `category: string` → `categories: string[]`
- `locationDescription: string` → `locationNote: string`
- 保留 `address / latitude / longitude / poiName / mapAddress`
- 同步改 `isPublishPendingStoreDraft` 守卫、`savePublishPendingStoreDraft`/`readPublishPendingStoreDraft`。
- `shopScope`/`internalShopType` 不入 draft，提交时由 `storeKind` 派生（§A 映射）。

requirement #3（位置说明独立）：
- `applyPublishLocationSelection`：**移除对 `locationNote` 的写入**，只回填 `address/latitude/longitude/poiName/mapAddress`。
- `formatPublishLocationSummary`：描述不再拼 `locationNote`，只用 address/poiName。

表单字段（requirement #4/#5/决策5/6）：
- **店铺类型**（替换原「校内/校外」scope 切换 + 「校内类型」select）：单一固定下拉 `storeKind`，4 项：1 食堂档口 / 2 校内店铺 / 3 校外店铺 / 4 外卖等等（见 §A 映射表）。scope 由 storeKind 派生，不再单独切换。新增 copy `pendingStoreKindOptions`（`{value, label}` 4 项）。
- **所属学校**：下拉用 `getSchools()`（替换硬编码 `universityOptions`）；选中存 `schoolName`(+`schoolId`)。**仅当 `storeKind∈{1,2}`（校内）时显示**。
- **经营品类**：硬编码 12 项下拉/多选 → `categories: string[]`。新增 copy `pendingCategoryOptions`：`['食堂快餐','面食·粉类','饺子·馄饨','香锅·烤鱼','炸鸡·汉堡','烧烤·烤串','奶茶·果茶','咖啡·烘焙','川湘菜','轻食·沙拉','日韩简餐','便利店·超市']`。
- **店铺地址 + 位置**：保留地图选点卡片（校内外都用）；启用独立「位置说明」`locationNote` 文本域（已存在 UI，仅改绑定字段名）。
- 校验更新：`storeKind` 必填；`storeKind∈{1,2}` 时必填 `schoolName`；`categories` 非空；地址/经纬度（地图已选）必填。
- 提交 payload 由 `storeKind` 派生：`shopScope = storeKindToShopScope(storeKind)`；校内附加 `internalShopType = storeKindToInternalShopType(storeKind)` 与 **`schoolId`**（⚠️ 不传 `schoolName`，见联调结论1）。下拉里 `schoolName` 仅用于显示，提交取所选项的 `schoolId`。

### D. 主表单（`PublishMainFormStep.tsx` + `publish-review-state.ts`）

- **评分**：删 `getRatingDimensions` 及 `PublishRatingDimension` 中 packaging/delivery/cookSpeed/hygiene；固定渲染 4 项（taste/value/env/service）。`ratings` → 提交映射 taste_score/price_score/environment_score/service_score（value→price_score）。
- **标签**：改为拉 `getApplicableTags({shopType})`，渲染 `{id,name}` chips + 「换一批」按钮（带 `excludeIds` 累积去重，可用 `sessionId` UUID）；state 存选中 `tagIds:number[]`（≤5）。
- **菜品类别**：拉 `getDishCategories()` 渲染 chips（多选，因接口是数组）；state 存 `dishCategoryIds:number[]`。替换硬编码 `presetCategories`。
- **图片**：保持现有 eager 单张上传（见 §F）。
- **凭证**：见 §F。
- **人均**：`perCapita` 字符串 → 提交 `avg_price` 整数（`Number(perCapita)`，空则不传）。
- 提交就绪校验 `isPublishMainFormReady`：增加「无图片处于 uploading 态」；评分至少 1 项保持。

### E. 提交编排（`PublishReviewClient.tsx`）

替换假 `handleConfirmSubmit`：
1. 若 `isPendingStore`：先 `createPendingShop(draft)` → 取 `shopId`；失败按错误码弹 `PublishLimitDialog`（当日上限）或 toast。
2. `submitReview({ shop_id: shopId ?? Number(selectedStore.id), content, taste_score, price_score, environment_score, service_score, avg_price, images: 已上传URL[], tag_ids, dish_category_ids, voucher_url })`。
3. 成功（`code===200`）：**一律 `PublishSuccessScreen`**（响应无待审核标志，见疑点6）。`handleViewReview` 跳 `/review/${reviewID}`。
4. 失败：重复(30天) → `PublishDuplicateDialog`；其它 → `submitStatus='error'`（保留现有错误条）。
- `shop_id` 用整数：search/detail 的 id 为 number，注意 `selectedStore.id` 当前是 string，转换时 `Number()`。

### F. 图片 & 凭证上传方案（requirement #6 + 用户追问）

**图片（保持，仅加护栏）**：
- 维持 eager 单张上传：选图即 `uploadReviewImage(file)`（字段 `images`，取 `urls[0]`），本地 objectURL 预览 → 成功替换为后端 URL，失败可重试。
- 前端预校验保留：格式 jpeg/png/webp + ≤5MB（`validatePublishImage`），最多 9 张。
- 提交时：只取 `status==='uploaded'` 的 URL 进 `images`；任一张 `uploading` 时禁用发布按钮。
- 说明：该接口字段名为复数 `images` 且返回 `urls[]`，但本方案按「每请求单文件、取首个 URL」使用（与现实现一致），保留逐张进度/重试体验。

**凭证（新建真实上传）**：
- 新增隐藏 `<input type="file">`（仿图片），由凭证 sheet 的「上传/更换」按钮触发。
- 选文件 → `setVoucherStatus('uploading')` → `uploadVoucher(file)` → 成功存 `voucherUrl`+缩略图(本地 objectURL 或返回 URL)、`status='uploaded'`；失败 `status='failed'`（沿用 sheet 失败态）。
- 复用图片的 5MB/格式预校验。
- 删除假 `setTimeout`；提交时带 `voucher_url`（未上传则不传/空串）。

### G. 清理（requirement / 决策驱动的死代码）

- `src/content/mock/publish-review.ts`：移除 `PUBLISH_STORE_DIRECTORY`/`PUBLISH_RECENT_STORES`/`filterPublishStores`/`findPublishStoreById`/`recentlyReviewed`；保留仍被复用的 `PublishStoreScope` 类型（或迁到 state 文件）。`page.tsx` 不再用 `findPublishStoreById` 做 SSR 选店（改为纯客户端搜索进入）。
- copy 清理：删 `recentSectionTitle`、动态评分多余维度（保留 4 项 label）、`universityOptions`、`presetTags`、`presetCategories`、`campusTypeOptions`、原 `scopeIn`/`scopeOut`（若仅服务于已删的 scope 切换）；新增 `pendingStoreKindOptions`（店铺类型 4 项）、`pendingCategoryOptions`、「换一批」按钮文案。所有新增/改动 copy 走 `src/content/copy.ts` 集中管理（遵循 chinese-copy-management）。
- 同步更新受影响单测：`publish-review-state.test.ts`、`PublishStoreSearchStep.test.ts`、`publish-location-state.test.ts`、`publish-review.test.ts`。

## 验证（Verification）

1. **只读冒烟（计划/执行早期，安全）**：带登录态在浏览器/控制台调 GET 类确认响应形状：`/api/v1/web/schools`、`/api/v1/web/dish-categories`、`/api/v1/web/tags/applicable?shopType=4`、`/api/v1/search?tab=shop&keyword=食堂`。确认 §「契约疑点3」标签返回是扁平还是分组，定 mapper。
2. **写操作联调（执行阶段，会产生真实数据，需真实账号）**：
   - 上传图片/凭证 → 拿到 URL。
   - 创建待确认店铺（校内 + 校外各一次）→ 验证 `schoolName`/`categories[]`/`internalShopType`/经纬度被接受，确认 schema vs example 口径（疑点1）。
   - 发布评价（已确认店铺 → 成功页；待确认店铺 → 待审核页）→ 跳 `/review/{reviewID}`。
   - 触发重复评价 / 当日建店上限，记录真实错误码回填弹窗逻辑（疑点5）。
   - 确认正文最小长度（疑点4），必要时改 10→20。
3. **E2E / 浏览器**：用 chrome-devtools MCP 走完整流程（搜索→选店→主表单→凭证→确认→结果），iPhone 视口核对设计稿 `docs/design/publish-review/`。
4. **门禁全绿**：`pnpm run lint`、`pnpm run check:types`、`pnpm run check:deps`（注意删 mock 后无悬挂导出/依赖）、`pnpm run test`。

## 范围与不做

- 不做后端审核、店铺确认、榜单计算；前端只通过接口契约 + 待审核/空/错误态表达。
- 不在计划阶段触发任何写接口（建店/发布/上传会产生真实数据）。
- 经营品类暂硬编码；后端若提供「经营品类」接口后再替换（与菜品类别 `dish-categories` 是不同概念，勿混用）。
