---
title: 评价详情模块阶段计划
status: active
owner: frontend
scope: plans
updated: 2026-05-30
---

# 评价详情模块阶段计划

本文记录前台评价详情模块的当前状态、真实接口契约、字段对齐结论和后续联调阶段。评价详情是首页评价卡、搜索帖子结果、帖子热度榜、我的评价和我的点赞等入口的共同落点。

> 2026-05-30 更新：Phase 0–3（设计规格、静态详情页、互动栏、评论/回复区）已基于 mock 落地，本轮聚焦从 mock 过渡到真实 API 联调。接口契约以联调后端 `http://192.168.10.7:9090`（`NEXT_PUBLIC_API_BASE_URL`，即 Apifox 同源环境）2026-05-30 实测为准；Apifox 文档若与实测不一致，以实测为准并知会后端更新文档。
>
> 2026-05-30 二次更新（已实测后端）：Phase A（适配层 `src/libs/api/review-detail.ts`）、Phase B（详情主体只读）、Phase C（评论列表只读）已接真实接口落地。**已彻底过渡真实接口，移除 mock 数据回退**（`src/content/mock/review-detail.ts` 仅保留类型，删除 `getMockReviewDetailById` 等数据导出）。两处对旧结论的修正：① 评论**支持二级回复，且读列表已直接嵌套返回**——每条一级评论带 `replies: []`、回复带 `reply_to: {id, nickname}`；前端两级 UI（`CommentsSection`）已对接，适配层已递归解析，**无需后端再补字段**（早先"扁平单层不支持二级 / 读列表未返回回复"均为实测样本无回复导致的误判，已作废）；② 评价图片为远程对象存储绝对地址（`http://192.168.10.7:9000/...`），已在 `next.config.ts` 配 `images.remotePatterns` 放行，生产换 CDN 时需更新。

## 当前状态

已具备的基础：

- 路由与页面主体已实现：`src/app/(main)/review/[id]/page.tsx`、`ReviewDetailClient.tsx` 及 `_components/`（`StoreSummaryCard`、`ReviewBody`、`CommentsSection`、`BottomActionBar`、`ErrorState`）。
- 详情页已支持：店铺卡、作者、正文、图片、关键标签、四项子评分、点赞/踩/评论计数、两级评论回复、评论点赞、举报弹层、删除确认、游客登录引导与回跳、loading/empty/error 状态切换（由 `?status=` / `?viewer=` / `?sheet=` 驱动）。
- 数据源为 `src/content/mock/review-detail.ts`（`ReviewDetailData` 类型 + `getMockReviewDetailById`），页面 server component 直接读 mock，**尚无 `src/libs/api/review-detail.ts` 适配层**。
- 文案集中在 `src/content/copy.ts` 的 `reviewDetailPage`。

主要缺口：

- 没有评价详情 / 评论的 API 适配层与类型守卫（参照 `src/libs/api/home.ts`、`notifications.ts` 的 envelope + `isRecord` 守卫模式）。
- 详情主体、评论列表均未接真实接口；点赞、踩、评论发布、回复、评论点赞、举报、删除等写接口未接入。
- 真实数据下店铺卡、作者、评论结构存在字段缺口（见下）。

## 实测接口契约（2026-05-30）

统一信封：`{ code: number, message: string, data: T | null }`，成功码 `200`，鉴权过期 `code 10002` / HTTP 401（`client.ts` 已处理 refresh 重放）。

| 用途 | 方法 / 路径 | 备注 |
|---|---|---|
| 评价详情主体 | `GET /api/v1/reviews/{id}` | `id` 必须为数字，非数字返回 `400 评价ID不合法` |
| 评论列表 | `GET /api/v1/review/{id}/comments` | 注意是单数 `review`，与详情复数 `reviews` 不一致；空列表返回 `data.comments: null` |
| 点赞 / 踩 / 评论发布 / 回复 / 评论点赞 / 举报 / 删除 | 待确认 | GET 全 404，应为写接口（POST/DELETE），路径与请求体待在 Apifox / 与后端确认 |

### 详情主体 `data` 字段（`GET /api/v1/reviews/{id}`）

```jsonc
{
  "id": 1, "user": null,
  "shop": { "id": 1, "name": "学苑食堂一楼", "address": "武汉大学信息学部学苑食堂" },
  "content": "…", "overall_score": 4.5,
  "taste_score": 4.8, "price_score": 4.5, "environment_score": 4.2, "service_score": 4,
  "avg_price": 12,
  "images": [{ "id": 1, "url": "…", "sort_order": 1 }],
  "cover_image": "…",
  "tags": [{ "id": 1, "name": "香辣过瘾" }],
  "verified_status": 2,
  "like_count": 46, "dislike_count": 2, "comment_count": 9,
  "created_at": "1天前", "user_reaction": null
}
```

**✅ 可直接映射：** `content`、`overall_score`、`taste_score/price_score/environment_score/service_score`→`subRatings.taste/value/environment/service`（四项齐全）、`avg_price`、`like_count/dislike_count/comment_count`→`metrics`、`created_at`（相对串透传）、`tags[].name`、`images[].url`（按 `sort_order` 排序）、`shop.{id,name,address}`。

**🔴 少字段（UI 需要、详情接口未返回）：**

| 前端字段 | UI 位置 | 处理（决策：前端降级，不卡后端） |
|---|---|---|
| `store.coverUrl` | 店铺卡缩略图 | 走默认占位图（参照 `home.ts` 的 `DEFAULT_STORE_THUMB`） |
| `store.category` | 店铺卡品类行 | 详情 `shop` 无 category，缺失则隐藏该行 |
| `store.rating` | 店铺卡评分 | 复用评价级 `overall_score`（语义近似，标注） |
| `store.pricePerPerson` | 店铺卡人均 | 复用评价级 `avg_price` |
| `store.openHours` / `verifiedInfo` | 类型有、UI 未渲染 | 暂置空，不渲染 |
| `author.avatarUrl` | 作者头像 | 缺失走首字母兜底（UI 已支持） |
| `author.tag`（年级） | 类型有、UI 未渲染 | 暂置空 |
| `interactionState` | 底部栏高亮 | 由 `user_reaction` 映射：`null`→none、`1`→liked、`2`→disliked（已确认） |
| `viewerRole` | 举报/删除入口 | 纯前端态，由登录 session + `author.id===当前用户` 推导，非本接口 |

**🟡 多字段（返回但前端不用）：** `cover_image`、`images[].id`、`images[].sort_order`、`tags[].id`。

**⚠️ 类型/边界：** `id` number→string；`images` 对象数组→URL 数组；`tags` 对象数组→名称数组；`user` 可为 `null`（注销用户 → 昵称匿名化为「已注销用户」，头像走兜底）。

### 评论 `data.comments[]` 字段（`GET /api/v1/review/{id}/comments`）

读列表实测为**嵌套两级**：一级评论带 `replies: []`，回复带 `reply_to: {id, nickname}`。

```jsonc
{ "comments": [
  { "id": 2, "user": { "id": 1, "nickname": "用户小明" }, "content": "好吃！",
    "like_count": 2, "is_liked": false, "created_at": "13天前",
    "replies": [
      { "id": 3, "user": { "id": 1, "nickname": "用户小明" }, "content": "真的吗？",
        "like_count": 1, "is_liked": false, "created_at": "13天前",
        "reply_to": { "id": 1, "nickname": "用户小明" } }
    ] },
  { "id": 4, "user": { "id": 1, "nickname": "用户小明" }, "content": "好吃！",
    "like_count": 0, "is_liked": false, "created_at": "11天前" }
] }
```

**✅ 可映射（含二级）：** `id`、`user.nickname`→`author.name`、`content`、`like_count`→`likes`、`is_liked`→`isLiked`、`created_at`→`timeAgo`、`replies[]`→递归映射 `replies`、`reply_to.nickname`→`replyTo`。**后端读列表已直接嵌套返回回复关系，前端两级 UI（`CommentsSection`）已对接，无需后端再补字段。**

> 结论修正记录：早先因实测样本（`review_id=1`）恰好只有一条无回复的评论，误判为"读列表未返回回复关系、只能渲染一级"；后用有回复的样本实测确认读列表本就嵌套 `replies` + `reply_to`（方案 B），该误判及"待后端补 `root_id/parent_id`"的待办均作废。

**🔴 少字段 / 结构差异：**

- `location`（如「河南师范大学」）：无。
- **无分页元数据**：仅返回 `{comments}`，无 `total/page/size`，无法翻页 / 触底加载。
- 空列表为 `data.comments: null`（非 `[]`），适配层已强制兜底为 `[]`。
- 作者 `avatarUrl`、`tag`：无，走兜底。

## 决策结论（2026-05-30，已与负责人确认）

1. **店铺 / 作者缺失字段：前端降级，不卡后端。** 封面走占位图、店铺评分/人均复用评价级 `overall_score`/`avg_price`、缺失项隐藏；不阻塞联调上线。同步给后端开一份字段缺口清单，后续补齐再去降级。
2. **评论二级回复：读列表已嵌套返回，前端两级已对接。** 「查看评论详情」每条一级评论带 `replies: []`、回复带 `reply_to: {id, nickname}`，适配层已递归解析为 `ReviewComment.replies` / `replyTo`，`CommentsSection` 两级 UI 正常工作，无需后端再补字段。**仅剩分页缺口**：读列表只返回 `{comments}`，无 `total/page/size`，评论多时无法翻页 / 触底加载，待后端补分页字段（一级评论分页、回复随父返回）。
3. **接入范围：读写一起。** 本轮同时接详情读、评论读与互动写接口。写接口路径与枚举已确认（`user_reaction` 1赞/2踩/null、点赞踩同接口 toggle 取消、举报 `reason_type` 1–5）；仅错误码待后端补。

## 阶段计划

### Phase A：API 适配层与类型

目标：建立 `review-detail` 的真实数据边界，UI 仍可回退 mock。

- 新增 `src/libs/api/review-detail.ts`：定义 `BackendReviewDetail` / `BackendReviewComment` 类型与 `isRecord` 风格守卫，复用 `getBackendJson` 信封校验。
- 实现 `getReviewDetail(id)`、`getReviewComments(id)` 两个只读 adapter，输出现有 `ReviewDetailData` / `ReviewComment`。
- 落实降级映射：占位图、`overall_score`/`avg_price` 复用、`user===null` 匿名化、`images` 排序、`tags`/`comments` 取名与 null 兜底。
- `user_reaction`→`interactionState` 与 `verified_status` 阈值集中常量定义，不在 UI 用魔法数字。

验收：`pnpm run check:types`、`pnpm run lint`；adapter 单测覆盖正常、`user=null`、`comments=null`、字段缺失降级、非法 envelope。

### Phase B：详情主体只读联调

目标：`/review/[id]` 主体改读真实接口，保留 loading/empty/error。

- `page.tsx` 用数字 `id` 调 `getReviewDetail`；非数字 id 或 `data=null` → empty/not_found；网络/格式异常 → error。
- 保留 `?status=` 等调试开关用于本地验证状态切换。
- 店铺卡、作者、正文、图片、标签、子评分、互动计数按真实数据渲染并验证降级表现。

验收：`reviews/1` 等真实 id 可打开；非法 id、空数据、断网各自呈现正确状态；`pnpm run check:types`。

### Phase C：评论列表只读联调

目标：评论区改读 `GET /api/v1/review/{id}/comments`。

- 适配 `data.comments: null` → 空态；单层渲染，回复 UI 暂按降级（无 parent 时不展示二级容器）。
- 评论计数以详情 `comment_count` 为准，列表与计数不一致时以详情为准并标注。
- 标注分页缺口：当前一次性取回，待后端补 `total/page/size` 再接触底加载。

验收：有评论 / 空评论（`comments:null`）两种均正确；评论点赞态 `is_liked` 正确反映；`pnpm run test`。

### Phase D：互动写接口联调（读写一起）

目标：点赞、踩、评论发布、回复、评论点赞、删除评论、举报、删除评价接真实写接口。

**已确认接口契约（2026-05-30）：**

| 操作 | 方法 / 路径 | 请求体 | 返回关键 |
|---|---|---|---|
| 评价点赞 | `POST /review/{id}/like` | — | `{ like_count, dislike_count, user_reaction }` |
| 评价踩 | `POST /review/{id}/dislike` | — | 同上（对称） |
| 发评论 | `POST /review/{id}/comment` | `{ content }` | 新评论对象（含 `id/created_at`） |
| 回复评论 | `POST /review/review-comment/{id}/reply` | `{ content }` | 新回复对象（含 `reply_to`） |
| 评论点赞 | `POST /review/review-comment/{id}/like` | — | `{ liked }` |
| 删除评论 | `DELETE /review/review-comment/{id}` | — | — |
| 举报评价 | `POST /review/{id}/report` | `{ reason_type, reason_detail? }` | — |
| 删除评价 | `DELETE /reviews/{id}` | — | — |

**已确认枚举 / 语义：**

- `user_reaction`：`1`=赞、`2`=踩、`null`=无。
- **点赞 / 踩取消 = 同一接口再调一次切换**（已赞再调 `like` 即取消；赞→踩调 `dislike`，互斥由后端处理）。前端**以返回的 `{ like_count, dislike_count, user_reaction }` 为准覆盖本地**，不自行算互斥。
- **举报原因 `reason_type` 按 `REPORT_OPTION_KEYS` 顺序 1–5**：`1`=内容不实(`falseContent`)、`2`=广告营销(`spam`)、`3`=辱骂攻击(`abuse`)、`4`=图片不适(`inappropriateImg`)、`5`=其他(`other`)。`reason_detail` 为补充说明（选填）。
- **错误码：后端暂未提供。** 本轮各写接口失败统一走通用 Toast 文案，待后端补错误码后再细化映射（鉴权过期 401/10002 已由 `client.ts` 处理）。

**交互 / UI：**

- **举报评价 + 删除评价收口到右上角省略号（`MoreHorizontal`）的 `ActionSheet`**（常见项目样式）：自己的评价显示「删除评价」（danger 红字），他人的评价显示「举报评价」。现有 `handleMoreActions` 已是此结构，本轮接真实接口并对齐常见样式即可。
- **删除自己的评论：评论项加删除图标入口。** 当评论 `author.id === 当前用户 id`（来自 session）时，在该评论 / 回复右侧渲染删除图标（lucide `Trash2`），点击 → 二次确认 `Modal` → 调删除评论接口；删除父评论后其 `replies` 同步移除，`commentsCount` 减。图标按钮带 `aria-label`，文案集中到 `copy.comments`。
- 点赞 / 踩：乐观更新 + 以接口返回覆盖；失败回滚 + Toast。
- 评论 / 回复：提交成功用返回的真实对象（`id/created_at/reply_to`）替换本地临时项；失败保留草稿不清空。
- 鉴权过期跳登录回跳 `/review/<id>`；游客互动走登录引导（已有 `ensureAuthenticated`）。

**基础设施：**

- `client.ts` 补 `deleteBackendJson`（删评论 / 删评价是 `DELETE`，现有无 DELETE 方法），复用 401 refresh 重放。
- 适配层 `review-detail.ts` 加写函数；`reason_type` / `user_reaction` 用集中常量。

验收：点赞/踩 toggle 与互斥、评论/回复发布、评论点赞、删除自己评论、举报、删除评价全链路；`pnpm run lint`、`pnpm run check:types`、`pnpm run test`。

### Phase E：异常状态与移动 H5 验收

目标：确保真实数据下各异常态与 H5 体验可用。

- 校验 deleted/hidden/not_found/超时/操作过频等后端错误码到前端状态的映射。
- iPhone / Android 常见视口（360–430px）检查详情、评论区、底部输入栏、安全区不遮挡；检查长正文、长评论、空/错误态、console 无运行时错误。

验收：记录截图或验收结论；关键路径无横向滚动 / 遮挡 / 文本溢出。

## 待与后端确认清单

- 写接口**错误码**（已删除 / 操作过频 / 无权限等）→ 前端文案映射（路径、请求体、枚举均已确认，仅缺错误码）。
- `verified_status` 枚举语义与「已验证消费」阈值。
- 评论读列表分页字段 `total/page/size`（二级回复已嵌套返回、无需再补；仅缺分页）；是否补 `location`。
- 详情 `shop` 是否补 `cover_image`(店铺封面)/`category`/店铺级评分/营业时间；作者是否补 `avatar`/`年级`。
- 端点命名不一致：详情 `reviews`（复数）vs 评论 `review`（单数），是否统一。
- 评价图片对象存储域名：联调 `192.168.10.7:9000` 已在 `next.config.ts` 放行，生产正式 CDN 域名确定后更新 `images.remotePatterns`。

## 风险与降级

| 编号 | 风险 | 影响 | 处置 |
|---|---|---|---|
| R1 | 店铺卡缺封面/品类/店铺级评分 | 店铺卡信息不全 | 占位图 + 复用评价级 `overall_score`/`avg_price` + 隐藏缺失行（决策 1）；后端补齐再去降级 |
| R2 | 评论读列表无分页（二级回复已嵌套返回） | 评论多时无法翻页 | 当前一次性取回；待后端补 `total/page/size`（一级评论分页、回复随父返回）后接触底加载 |
| R3 | 评论无分页、空列表为 null | 无法翻页、空态误判 | null 兜底为空态；分页待后端补字段 |
| R4 | 写接口错误码未定（路径/枚举已确认） | 失败态文案不精确 | 本轮失败走通用 Toast，待后端补错误码再细化映射 |
| R5 | `user=null`（注销用户） | 作者展示异常 | 昵称匿名化「已注销用户」+ 头像兜底 |
| R6 | 端点单复数不一致 | 易混淆维护 | 适配层按实测固定，知会后端统一 |
