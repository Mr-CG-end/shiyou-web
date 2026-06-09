---
title: 店铺详情模块阶段计划
status: active
owner: frontend
scope: plans
updated: 2026-05-30
---

# 店铺详情模块阶段计划

本文记录前台店铺详情模块的当前状态、真实接口契约、字段对齐结论和后续联调阶段。店铺详情是首页店铺榜、评价卡店铺入口、搜索店铺结果、评价详情页店铺卡的共同落点（`/store/[id]`）。

> 2026-05-30：静态页（页面主体、评分总览、信息列表、评价卡、5 态状态机）已基于 mock 落地，本轮聚焦从 mock 过渡到真实 API 联调。接口契约以联调后端 `http://192.168.10.7:9090`（`NEXT_PUBLIC_API_BASE_URL`）**2026-05-30 实测为准**。
>
> 实测与 Apifox 文档的关键出入（以实测为准，已知会后端更新文档）：
> 1. `detail.categories` 实测是**名称字符串数组** `["食堂快餐","面食·粉类"]`，**不是 id 数组**——店铺详情页**无需再调 `dish-categories` 字典**，直接展示。
> 2. `detail.images` 实测可为 `null`（非数组）；`detail.businessHours` 可为空串 `""`，均需兜底。
> 3. 评价列表项实测**含 `images:[{url,sort_order}]` + `dislike_count` + `tags`**（文档未列），评价卡图片与踩数可直接填。
> 4. 评价列表路径带末尾斜杠会 **301**，必须用**无斜杠** `/api/v1/reviews/shops/{shop_id}`。
> 5. 店铺不存在返回 `code 3101 / "店铺不存在"`（HTTP 200、无 `data`）→ `unavailable` 态。

## 当前状态

已具备的基础：

- 路由与页面主体：`src/app/(main)/store/[id]/page.tsx`、`StoreDetailClient.tsx` 及 `_components/`（`StoreHeroSummary`、`StoreScoreOverview`、`StoreInfoList`、`StoreReviewToolbar`、`StoreReviewCard`、`StoreDetailSkeleton`、`StoreDetailEmptyReviews`、`StoreDetailErrorState`、`StoreDetailUnavailable`）。
- 状态机 `store-detail-state.ts`：`loading / normal / empty_reviews / unavailable / error` 五态 + `resolveStoreDetailStatus`（数据缺失→`unavailable`、评价为空→`empty_reviews`），已含单测。游客登录覆盖层 `sheet=login`。
- 数据源 `src/content/mock/store-detail.ts`（`StoreDetailData` / `StoreDetailReviewItem` + `getMockStoreDetailById`），页面 server component 直接读 mock，**尚无 `src/libs/api/store-detail.ts` 适配层**。
- 文案集中在 `src/content/copy.ts` 的 `storeDetailPage`。
- 评价区当前仅「标题 + 计数」，**无筛选/排序控件**（不存在筛选参数缺口）。

主要缺口：

- 没有店铺详情 / 店铺评价列表的 API 适配层与类型守卫（参照 `src/libs/api/review-detail.ts`、`home.ts` 的 envelope + `isRecord` 守卫模式）。
- 详情主体、评价列表均未接真实接口。
- 真实数据下存在字段缺口与枚举映射（见下）。

## 实测接口契约（2026-05-30 实测）

统一信封：`{ code: number, message: string, data: T | null }`，成功码 `200`。店铺详情页**只用前两个**。

| 用途 | 方法 / 路径 | 鉴权 | 备注 |
|---|---|---|---|
| 店铺详情主体 | `GET /api/v1/shop/detail/{id}` | 公开 | 端点单数 `shop`；不存在返回 `code 3101` |
| 店铺评价列表 | `GET /api/v1/reviews/shops/{shop_id}?page=&size=` | 公开 | **无末尾斜杠**（带斜杠 301）；`reviews` 模块、复数 `shops`；**自带分页** `total/page/size/total_page` |
| ~~菜品类别字典~~ | `GET /api/v1/web/dish-categories` | 公开 | **店铺详情页不再需要**（`detail.categories` 已是名称数组）；仅发布评价选类别时用 |
| 创建待确认店铺 | `POST /api/v1/web/shop/pending` | bearer | 发布评价找不到店铺时新建（非详情页，发布流程用） |
| 补充店铺信息 | `PUT /api/v1/web/shop/pending/{id}/supplement` | bearer | 同上 |

### 详情主体 `data` 字段（`GET /api/v1/shop/detail/{id}`）

```jsonc
{
  "id": 1, "name": "学苑食堂一楼",
  "shopScope": 1,                 // 1-校内，2-校外
  "schoolId": 1,                  // 校内有值，校外 null
  "internalShopType": 1,          // 1食堂 2商业店铺 3摊位 4其他
  "categories": ["食堂快餐", "面食·粉类"],  // 实测：名称字符串数组（非 id）
  "address": "武汉大学信息学部学苑食堂",
  "locationNote": "信息学部图书馆对面",
  "avgPrice": 15,                 // 评价不足 3 条时为 null
  "avgScore": 4.25,               // 评价不足 3 条时为 null
  "effectiveReviewCount": 128,    // 参与统计的有效评价数
  "hotIndex7d": 0,
  "status": 1,                    // 1-上线，0-下线
  "confirmStatus": 1,             // 1已确认 0待确认 2已驳回 3需补充 4已合并
  "images": null,                 // 实测可为 null（店铺封面）
  "businessHours": ""             // 实测可为空串
}
```

**✅ 可直接映射 → `StoreDetailData`：** `id`(number→string)、`name`、`address`→`address`/`info.address`、`locationNote`→`locationDescription`/`info.locationDescription`、`categories.join(' · ')`→`category`/`info.category`（**实测已是名称数组，直接拼**）、`effectiveReviewCount`→`reviewsCount`/`scoreOverview.reviewsCount`。

**🔴 少字段 / 需映射（决策：前端降级 + 枚举常量，不卡后端）：**

| 前端字段 | 处理 |
|---|---|
| `rating` / `scoreOverview.rating` ← `avgScore` | `avgScore` 为 null（评价 < 3 条）时降级展示「评分计算中」，不渲染星级数值 |
| `pricePerPerson` ← `avgPrice` | 同上为 null 时降级「暂无人均」 |
| `openHours` / `info.openHours` ← `businessHours` | 实测可为空串 `""`，空则隐藏营业时间行 |
| `primaryImageUrl` / `thumbnailUrls` ← `images` | 实测可为 `null`，兜底：封面走占位图、缩略图空数组 |
| `scopeLabel` ← `shopScope` + `internalShopType` | 前端枚举常量拼「校内 · 食堂 / 校外」等，不在 UI 写魔法数字 |
| `verified` ← （detail 无店铺级"已验证"字段） | 暂用 `confirmStatus===1` 近似或省略，**语义待后端确认** |
| `scoreOverview.verifiedPercent` ← （detail 无"已验证占比"） | 详情不返回，降级隐藏该项，待后端补 |

**🟢 可访问性 → `unavailable` 态：** `code 3101`（店铺不存在）/ 其他非 200、`status===0`（下线）、`confirmStatus ∈ {0,2,3,4}`（非已确认）→ 统一走 `StoreDetailUnavailable`。

**🟡 多字段（返回但前端暂不用）：** `hotIndex7d`、`schoolId`（除非用于按校展示）、`internalShopType`（仅用于 `scopeLabel`）。

**⚠️ 边界：** `id` number→string；`avgPrice/avgScore` 可为 null；`images` 可为 `null`（→ `primaryImageUrl` 走占位图）；`businessHours` 可为空串。

### 评价列表 `data.list[]` 字段（`GET /api/v1/reviews/shops/{shop_id}`，实测）

```jsonc
{ "list": [ {
  "id": 1, "user": null, "shop": null,
  "content": "…", "overall_score": 4.5, "avg_price": 12,
  "images": [{ "id":1, "url":"http://192.168.10.7:9000/…webp", "sort_order":1 }],
  "cover_image": "http://192.168.10.7:9000/…webp",
  "tags": [{ "id":1, "name":"香辣过瘾" }],
  "verified_status": 2, "like_count": 46, "dislike_count": 2, "comment_count": 9,
  "created_at": "1天前", "user_reaction": null
} ], "total": 1, "page": 1, "size": 2, "total_page": 1 }
```

**✅ 可映射 → `StoreDetailReviewItem`（实测字段比文档全）：** `id`、`user?.nickname`→`authorName`（`user` 可 null）、`created_at`→`publishedAt`（相对串透传）、`verified_status===2`→`verified`、`overall_score`→`rating`、`content`→`contentSummary`、`images[].url`（按 `sort_order` 排序）→`images`、`images.length`→`imagesTotalCount`、`like_count`→`metrics.likes`、`dislike_count`→`metrics.dislikes`、`comment_count`→`metrics.comments`；分页 `total/page/size/total_page`（**自带分页，前端触底加载**，`hasMore = page < total_page`）。

**🔴 少字段 / 结构差异：**

- `user` 实测可为 `null`（注销用户）：昵称匿名化「已注销用户」，头像走兜底（复用评价详情 `appCopy.reviewDetailPage.author.anonymousName`）。
- `authorAvatarUrl`：列表无头像 → 走首字母兜底。
- `isLatest`：纯前端态（首条标「最新」），后端不返回。
- 图片为远程对象存储绝对地址（`192.168.10.7:9000`），`next.config.ts` `remotePatterns` 已放行（评价详情阶段已配）。

## 决策结论（待与负责人 / 后端确认）

1. **店铺缺失字段：前端降级，不卡后端。** `avgScore/avgPrice` null → 降级文案；`verifiedPercent`、店铺级 `verified` detail 不返回 → 隐藏或用 `confirmStatus` 近似；`scopeLabel` 前端枚举映射。给后端开字段缺口清单，后续补齐再去降级。
2. **品类名称：直接用 `detail.categories`。** 实测已是名称字符串数组，`categories.join(' · ')` 即可，**不需 `dish-categories` 字典、不需额外请求**。
3. **评价列表读写：本轮只读。** 评价卡为只读、点击跳评价详情 `/review/[id]`；点赞/踩等互动不在店铺详情页内联（在评价详情页处理）。
4. **接入范围：详情读 + 评价列表读（含分页）。** 写接口（创建/补充待确认店铺）属发布评价流程，不在本模块本轮范围。

## 阶段计划

### Phase A：API 适配层与类型

- 新增 `src/libs/api/store-detail.ts`：定义 `BackendShopDetail` / `BackendShopReviewItem` 类型与 `isRecord` 守卫，复用 `getBackendJson` 信封校验。
- 实现 `getStoreDetail(id)`、`getStoreReviews(shopId, { page, size })` 两个只读 adapter，输出现有 `StoreDetailData` / `StoreDetailReviewItem`（**无需 `dish-categories`**）。
- 落实降级映射与枚举常量：`shopScope/internalShopType`→`scopeLabel`、`code 3101`/`confirmStatus`/`status`→可访问性、`avgScore/avgPrice` null 降级、`images=null` 占位、`businessHours` 空降级、`user===null` 匿名化、`categories.join`。
- 验收：`pnpm run check:types`、`pnpm run lint`；adapter 单测覆盖正常、`avgScore=null`、`code 3101`/`status/confirmStatus` 不可访问、`user=null`、`list` 空、非法 envelope。

### Phase B：详情主体只读联调

- `page.tsx` 用数字 `id` 调 `getStoreDetail`；`code 3101`/下线/未确认 → `unavailable`，网络/格式异常 → `error`。
- Hero/评分总览/信息列表按真实数据渲染并验证降级（无评分、空营业时间、`images=null`）。
- 保留 `?status=` 等调试开关。
- 验收：真实 `shop_id`（如 1、2）可打开；`detail/99` → unavailable；断网 → error；`pnpm run check:types`。

### Phase C：评价列表只读联调（含分页）

- `getStoreReviews` 接入（**无斜杠路径**），首屏 + 触底加载（`hasMore = page < total_page`），参照首页 / 通知分页模式。
- 评价为空 → `empty_reviews`；评价卡按实测渲染图片（`images[].url` 排序）与踩数。
- 评价卡点击跳 `/review/[id]`。
- 验收：有评价 / 空评价、翻页加载、远程图加载正常；`pnpm run test`。

### Phase D：移动 H5 验收

- iPhone / Android 常见视口（360–430px）检查 Hero、评分总览、信息列表、评价列表、底部安全区；长店名 / 长地址 / 空与错误态 / console 无运行时错误。
- 远程评价图域名 `192.168.10.7:9000` 已在评价详情阶段放行 `remotePatterns`；生产 CDN 域名定后更新。
- 验收：记录截图或结论；关键路径无横向滚动 / 遮挡 / 文本溢出。

## 待与后端确认清单

- 店铺级「已验证」标识与「已验证占比」`verifiedPercent`：详情是否补，或确认前端用 `confirmStatus` 近似。
- `avgScore/avgPrice` 为 null 的判定阈值（确认「评价 < 3 条」）与前端降级文案口径。
- 枚举语义二次确认：`shopScope` / `internalShopType` / `confirmStatus` / `status` / `verified_status` / 错误码 `3101`。
- 端点不一致：详情 `shop`（单数）/ 评价列表 `reviews/shops`（复数、**无末尾斜杠**），是否统一。
- 店铺图片对象存储生产域名（用于 `remotePatterns`）。

## 风险与降级

| 编号 | 风险 | 影响 | 处置 |
|---|---|---|---|
| R1 | `avgScore/avgPrice` 评价 < 3 条为 null | 评分 / 人均无值 | 降级「评分计算中 / 暂无人均」，不渲染星级数值 |
| R2 | `images=null` / `businessHours` 空串 | 封面 / 营业时间缺失 | 封面走占位图、缩略图空、营业时间行隐藏 |
| R3 | detail 无店铺级 `verified` / `verifiedPercent` | 已验证信息不全 | 隐藏或用 `confirmStatus` 近似（待确认）|
| R4 | 下线 / 未确认 / 不存在店铺（`code 3101`） | 误展示 | `code/status/confirmStatus` 判定统一走 `unavailable` |
| R5 | 评价列表路径带斜杠 301 | 请求被重定向 | 适配层固定用无斜杠 `/reviews/shops/{id}` |
| R6 | 端点单复数不一致 | 易写错 | 适配层按实测固定，知会后端统一 |
