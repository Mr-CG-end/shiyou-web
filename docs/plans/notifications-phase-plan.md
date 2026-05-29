---
title: 通知模块阶段计划
status: rest_ws_integrated
owner: frontend
scope: plans
updated: 2026-05-29
---

# 通知模块阶段计划

本文记录前台通知模块的当前完成度、需求边界、阶段任务、待解决问题和接口对齐清单。通知入口是底部主导航的「通知」Tab，路由 `/notifications`，实现位于 `src/app/(main)/notifications/`，列表数据上下文位于 `src/app/(main)/_notifications/NotificationsContext.tsx`，底部角标由 `src/app/(main)/_components/MainBottomNav.tsx` 渲染。设计依据 `docs/design/notifications/ui-spec.md`。

通知模块目前已接入后端真实 REST 接口与 websocket 基础实时通道：REST adapter 位于 `src/libs/api/notifications.ts`，WS 解析与 URL 构造位于 `src/libs/notifications/ws.ts`，主布局通过 `NotificationsRealtimeBridge` 维护底部未读角标与账号状态弹窗。移动 H5 / 微信 WebView 真机验收仍待补充。

> **接口实测结论（2026-05-29）**：4 个 REST 接口已对真实测试环境 `http://192.168.10.7:9090` 实测**全部连通可用**，统一响应 envelope 与列表分页结构已确认。websocket 端点 `ws://192.168.10.7:9090/api/v1/ws` 也已实测**握手 `101` 可连**（鉴权用 `?token=` query），但连上后无推送、消息协议待后端定稿（详见「接口清单与格式参数」「执行记录」）。因此本模块已具备接入真实 REST 接口的条件，阻塞点从「后端契约未知」转为「前端接线 + 鉴权透传」；websocket 仅余消息协议未定。

## 当前完成度

已完成的前端基础：

- `/notifications` 已委托到 `NotificationsClient`，私有组件集中在 `src/app/(main)/notifications/_components/`。
- 已实现顶部校园插画头图、分类 Tabs、通知卡片列表、未读红点、时间、右侧进入箭头和底部主导航。
- 已覆盖 normal / loading / empty / error 四态，以及切换 Tab 后的「当前分类暂无通知」空态。
- 通知卡片按 `type` 映射图标、Tab 归属和点击落点；`report_result` 在 v1 不可点击、不渲染进入箭头。
- 所有用户可见中文文案集中在 `appCopy.notificationsPage`，未散落硬编码。
- 底部角标读取 `NotificationsContext` 的 `unreadCount`，遵循 `0` 不显示 / `1-99` 显示数字 / `>99` 显示 `...` 规则；可访问名称走 `appCopy.mainNav.notificationsBadgeAriaLabel(count)`。
- 分类已从「全部 / 系统 / 审核 / 互动」四 Tab 收敛为「全部 / 系统（含审核）/ 互动」三 Tab，与后端 `type`（1-互动 / 2-系统含审核）对齐；审核类通知（`voucher_audit` / `review_audit` / `shop_status`）归入「系统」Tab。`docs/design/notifications/ui-spec.md` 已同步。
- 列表、未读数、单条已读、批量已读已通过 `src/libs/api/notifications.ts` 接入真实接口；页面层消费 adapter 返回值，不直接拼接后端响应。
- 鉴权透传已打通：`/api/backend` 代理转发 `Authorization`，`getBackendJson` / `putBackendJson` 从内存 session 附带 Bearer token，并在 `401` / `10002` 后刷新重试一次。
- 通知中心已落地登录态拦截；未登录进入 `/notifications` 会跳 `/login?redirect=/notifications`。
- websocket 基础接线已落地：连接 `?token=`，以 `data.un_read_count` 作为绝对未读数覆盖 REST 基线；`ban_alert` / `account_changed` 会清 session 并弹全局不可关闭提示，引导重新登录。
- `src/content/mock/notifications.ts` 仍保留为类型、纯函数 helper 与测试数据来源；`MOCK_NOTIFICATIONS` 不再作为通知页真实数据源。

## 待完成项

需要后续补齐的工作：

- 移动 H5 / 微信 WebView 真机验收记录（360px / 390px / 430px 视口、各状态截图或文字结论、console 检查）。
- 真机联调时抓取一次真实 `un_read_count` websocket 推送原文，确认测试环境消息生成 worker 恢复后与当前 payload-shape 识别逻辑一致。

明确不属于通知模块的能力：

- 后端通知生成、推送任务、消息存储、`jsapi_ticket` / websocket 服务端实现。
- 短信推送、App 推送、「全部已读」「删除通知」等 spec 已排除的能力。
- 审核流程、举报处理、店铺确认、账号注销等业务本身；通知只负责承接这些业务产生的消息和跳转入口。
- 后台管理端、数据库、RBAC、排行计算任务。

## 设计风格约束

通知模块后续修改必须延续现有设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/notifications/ui-spec.md` 和参考图优先，其次是 ShiYou token（`src/styles/global.css`）。
- 保持暖色校园美食社区气质：米白背景、柔和粉色主色、白色圆角通知卡片、轻阴影、顶部校园插画、手绘风通知图标。
- 样式优先使用 `bg-sy-*`、`text-sy-*`、`border-sy-*`、`rounded-sy-*`、`shadow-sy-*` token；不引入随机 hex 色、重阴影、深色科技风或冷色 SaaS 面板。
- `antd-mobile` 只承接 Tabs、Skeleton、Toast 等移动端交互能力；卡片和状态骨架继续按现有自定义组件风格实现。

## 阶段计划

### Phase 0：规格与模块边界对齐（已完成）

目标：明确通知模块的页面结构、状态、类型映射和模块边界。

- 核对 `docs/design/notifications/ui-spec.md`，确认包含头图、Tabs、列表、四态和底部导航。
- 明确通知只承接业务消息与跳转，不实现审核 / 举报 / 店铺 / 账号业务本身。
- 区分前端可实现能力与后端 / 推送能力。

验收：UI spec 覆盖完整结构、状态、类型映射和点击落点。

### Phase 1：静态结构与视觉骨架（已完成）

目标：具备可浏览的通知中心主界面。

- 建立 `/notifications` 到 `NotificationsClient` 的页面入口，私有组件集中在 `_components/`。
- 实现头图、Tabs、通知卡片、未读红点、时间和进入箭头。
- 按 spec 对齐移动端单列布局、安全区和底部留白。

验收：`/notifications` 首屏可见核心结构；360px-430px 无横向滚动或遮挡。

### Phase 2：状态、类型映射与交互闭环（已完成）

目标：四态完整，类型映射和点击落点正确。

- 覆盖 normal / loading / empty / error 和切 Tab 空态。
- 按 `type` 映射图标、Tab 归属、点击落点；`report_result` 不可点击。
- 点击卡片本地标记已读并跳转关联页面。
- 文案集中到 `appCopy.notificationsPage`。

验收：各状态可被手动验证；点击落点与 spec 一致；无硬编码中文。

### Phase 3：分类对齐后端 type（已完成）

目标：前端 Tab 与后端 `type`（1-互动 / 2-系统含审核）对齐。

- 将四 Tab 收敛为三 Tab：全部 / 系统（含审核）/ 互动。
- `TYPE_TAB` 中审核类（`voucher_audit` / `review_audit` / `shop_status`）改归 `system`。
- 同步 `appCopy.notificationsPage.tabs`、`NotificationsTabs`、`normalizeTabParam` 与 spec 文档。

验收：`pnpm run check:types`、`pnpm run lint` 通过；spec 文字与代码一致；旧 `?tab=audit` 链接回退到 `all`。

### Phase 3.5：鉴权透传打通（已完成）

目标：让浏览器经同源代理调用受保护通知接口时携带有效凭证。

- `src/app/api/backend/[...path]/route.ts` 在 `buildRequestHeaders` 中增加转发 `authorization` 头。
- 请求客户端（`src/libs/api/client.ts` 的 GET/PUT 通道）从内存 session 读取 `getSession()?.token`，按 `Authorization: Bearer <token>` 附带；token 失效（401 / `10002`）时走 `restoreSession()` 刷新后重试一次。
- 确认 PUT 通道：当前 client 仅有 `postJson` / `postBackendJson` / `getBackendJson`，无 PUT helper，需补 `putBackendJson`。

验收：用有效短信登录会话调用 `GET /notifications/unread` 返回 `200`；未登录或 token 失效返回前端可识别的鉴权错误。

### Phase 4：真实接口 adapter 与字段对齐（已完成）

目标：用 `src/libs/api/notifications.ts` adapter 接入真实接口，页面层不直接拼接接口响应。

- ✅ 列表外层结构与列表项字段均已实测确认（接口清单 §1）：`data = { list, total, page, size, total_page }`，列表项含 `id` / `receiver_id` / `sender_id` / `type` / `sub_type` / `title` / `content` / `related_type` / `related_id` / `is_read` / `created_at`。
- adapter 负责：`id`/`related_id` integer ↔ string、`is_read` ↔ `read_status` 映射；`type`(1/2) → Tab 归属；蛇形 ↔ camelCase、query 清洗、错误归一；复用现有 `/api/backend/...` 代理与请求客户端，不新建 HTTP 客户端。
- 细分类型 / 图标 / 落点由前端自行辨识（不依赖空的 `sub_type`、不待后端确认）：按 `type`+`related_type` 组合映射，见接口清单 §1 映射表（P5 / P15）。

验收：adapter 单元测试覆盖映射与错误归一；页面消费 adapter 返回值而非原始响应。

### Phase 5：未读总数、已读写入与分页（已完成）

目标：角标走真实未读总数，标记已读写回后端，列表支持分页。

- 接入真实未读总数源 `GET /api/v1/notifications/unread`（实测返回整数 `data`），替换 mock 派生角标。
- 点击 / 批量已读调用 `PUT /api/v1/notifications/{id}` 与 `PUT /api/v1/notifications/batch`（均实测 `200`），失败回滚本地状态。
- 列表接入 `page` / `size` 分页；时间改为按 `created_at` 前端计算。
- 登录态拦截落地：未登录跳 `/login?redirect=/notifications`。

验收：角标数值来自真实未读源；已读写入失败有兜底；分页与时间渲染可验证。

### Phase 6：websocket 实时角标（已完成，待真机推送原文复核）

目标：接线 websocket 驱动角标实时更新。

- 连接 `ws://<host>/api/v1/ws`，鉴权用 `?token=<AccessToken>` query（浏览器无法设头，已实测唯一可行方式），token 取自内存 session。
- 实现一个共享 WS 客户端：解析 `WSMessage`，按 `type` 分发；**无需发送订阅帧 / 心跳帧**。
- 通知模块按 payload 形状辨识红点消息：收到 `WSMessage` 时若 `data.un_read_count` 存在即把角标置为该值（绝对值，不做客户端 +1，不强依赖 `type` 字符串）；收口到 `NotificationsContext`。
- 角标数据源统一为「WS 推送的绝对未读数」覆盖「`GET /notifications/unread` 基线」；连接 / 重连后先用 REST 基线兜底，再由 WS 推送对齐。
- 重连兜底：断线自动重连，重连成功后重新拉一次 `GET /notifications/unread`。
- `ban_alert` / `account_changed` 在分发层路由给全局弹窗处理器，弹窗与强制登出按接口清单 §6 实现（封禁弹窗对齐 `requirements.md` 第 25 / 55 条，文案进 `appCopy`）。
- 不依赖后端补充即可接线：红点消息按 `data.un_read_count` 形状辨识（P16），细分 / 图标 / 落点按 `type`+`related_type` 辨识（§1 映射表）；`account_changed` 的 `change_type` 用于文案分支，未知值走兜底文案。

验收：未读数变化时角标实时更新且为绝对值；多端 / 多标签页一致；断线重连后角标自愈、与 REST 基线对齐；收到 `ban_alert` 弹封禁弹窗并强制登出、收到 `account_changed` 弹变更提示。

### Phase 7：移动 H5 验收（待完成）

目标：确认通知中心在真实移动端约束下可用。

- 检查 360px / 390px / 430px 视口、长标题 / 长正文截断、各状态。
- 检查底部导航不遮挡最后一张卡片，角标 0 / 1-99 / >99 显示规则。
- 检查 console 无关键运行时错误。

验收：保留截图或文字记录；关键路径无横向滚动、遮挡或运行时错误；观感符合 spec。

## 接口清单与格式参数

后端统一响应 envelope：`{ "code": 200, "message": "成功", "data": ... }`。以下接口均需 `bearerAuth`，实测鉴权方式为请求头 `Authorization: Bearer <AccessToken>`（AccessToken 取自登录接口响应 body）。下列响应均为 2026-05-29 对 `http://192.168.10.7:9090` 实测结果。

### 1. `GET /api/v1/notifications` — 请求通知消息（列表）

- 鉴权：bearerAuth
- Query 参数：

  | 参数 | 位置 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- | --- |
  | `page` | query | integer | 是 | 页码，示例 `1` |
  | `size` | query | integer | 是 | 每页条数，示例 `10` |
  | `type` | query | integer | 否 | `1-互动` `2-系统`（系统含审核）；不传为全部 |

- 实测响应（外层分页 + 列表项字段均已用有数据账号确认）：

  ```json
  { "code": 200, "message": "成功", "data": {
    "list": [
      { "id": 8, "receiver_id": 3, "sender_id": 2, "type": 1, "sub_type": "",
        "title": "收到新点赞", "content": "你的评价收到了一个新的赞",
        "related_type": 1, "related_id": 1, "is_read": false,
        "created_at": "2026-05-29T06:43:19+08:00" }
    ],
    "total": 23, "page": 1, "size": 10, "total_page": 3 } }
  ```

  分页字段：

  | 字段 | 类型 | 说明 |
  | --- | --- | --- |
  | `data.list` | array | 通知项数组 |
  | `data.total` | integer | 总条数 |
  | `data.page` | integer | 当前页 |
  | `data.size` | integer | 每页条数 |
  | `data.total_page` | integer | 总页数 |

  列表项（`list` 元素）字段：

  | 字段 | 类型 | 说明 |
  | --- | --- | --- |
  | `id` | integer | 通知 id（前端 mock 用 string，adapter 需统一） |
  | `receiver_id` | integer | 接收者用户 id |
  | `sender_id` | integer | 发送者用户 id；系统消息为 `0` |
  | `type` | integer | `1-互动` `2-系统`（驱动 Tab 归属） |
  | `sub_type` | string | 细分类型；**实测样本均为空 `""`**（见 P15，前端图标/落点映射缺依据） |
  | `title` | string | 标题（后端下发文案） |
  | `content` | string | 正文（后端下发文案） |
  | `related_type` | integer | 关联实体类型，实测值：`1` 评价（点赞/审核）、`2` 评价（评论）、`3` 评论（回复）、`0` 无关联（系统通知） |
  | `related_id` | integer | 关联实体 id；`related_type=0` 时为 `0` |
  | `is_read` | boolean | 已读状态（前端 mock 用 `read_status`，adapter 需映射） |
  | `created_at` | string | ISO8601 带时区（`+08:00`）；无 `time_display`，前端按此计算相对时间 |

  实测样本覆盖：`type=1` 有「收到新点赞 / 收到新评论 / 收到评论回复」，`type=2` 有「版本更新（related_type=0）/ 评价审核通过 / 评价审核未通过（related_type=1）」。

  **前端辨识映射（基于 user3 全 23 条实测，不依赖空的 `sub_type`，见 P5 / P15）**：

  - **落点规则（产品确认，简化）：能跳的统一跳到对应评价详情页**。
    - `related_id == 0` ⇒ 不可点击（实测所有系统公告 / 系统维护 / 账号安全提醒及汇总类互动均为 `related_type=0 & related_id=0`，无导航目标）。
    - `related_id != 0` ⇒ 跳 `/review/{related_id}`（不区分点赞 / 评论 / 回复 / 审核，一律落到对应评价页）。

  | type | related_type | 含义（实测标题） | Tab | 点击落点 |
  | --- | --- | --- | --- | --- |
  | 1 | 1 / 2 / 3 | 收到点赞 / 收到新评论 / 收到评论回复 | 互动 | `/review/{related_id}` |
  | 2 | 1 | 评价审核通过 / 未通过 | 系统 | `/review/{related_id}` |
  | 1 / 2 | 0 | 点赞汇总 / 系统公告 / 账号安全提醒等 | 按 type | 不可点击（`related_id=0`） |

  - 实测真实通知只深链到评价，无指向店铺 / 个人设置的目标；前端按上表实现，遇 `related_id=0` 或未知 `related_type` 一律退化为不可点击。
  - 待真机联调核对：`related_type=3` 的 `related_id` 应为评价 id（落点假设其指向评价）；若实际指向评论 id 导致 `/review/{id}` 错位，再退化该类为不可点击。
  - 图标按 `(type, related_type)`（必要时叠加 `title` 关键词）映射，替换现有依赖 6 个细分 type 字符串的方案。

### 2. `GET /api/v1/notifications/unread` — 获取未读消息数

- 鉴权：bearerAuth
- 无参数。
- 实测响应：`{ "code": 200, "message": "成功", "data": 1 }`，`data` 为整数未读数。
- 用途：作为底部角标的真实未读基线，也是 websocket 连接 / 重连后的对齐基线。
- 实测该接口返回 `1`，但同账号列表里 `is_read=false` 条数多于 1（见 P14）。前端处理：角标只认本接口值、列表项红点用各自 `is_read`，二者独立展示、不强求一致，故非接入阻塞。

### 3. `PUT /api/v1/notifications/{id}` — 设置单条通知已读状态

- 鉴权：bearerAuth
- Path 参数：`id`（integer，必填，示例 `5`）
- Request Body（`application/json`，必填）：

  ```json
  { "is_read": true }
  ```

  | 字段 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- |
  | `is_read` | boolean | 是 | 是否已读 |

- 实测响应：`{ "code": 200, "message": "成功", "data": 0 }`。缺 `is_read` 时返回 `400 { "message": "IsRead是必填项" }`，必填校验生效。
- 注：对不存在的 `id` 仍返回 `200`（无操作幂等），前端无法据此区分「通知不存在 / 未改动」（见 P11）。

### 4. `PUT /api/v1/notifications/batch` — 批量设置通知已读状态

- 鉴权：bearerAuth
- Request Body（`application/json`，必填）：

  ```json
  { "ids": [3, 4], "is_read": false }
  ```

  | 字段 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- |
  | `ids` | integer[] | 是 | 通知 id 列表 |
  | `is_read` | boolean | 是 | 目标已读状态 |

- 实测响应：`{ "code": 200, "message": "成功", "data": 0 }`。

### 5. websocket 实时通知 — `ws://192.168.10.7:9090/api/v1/ws`（端点已实测可连，消息协议待定）

- 端点：`ws://<host>/api/v1/ws`（测试环境 `ws://192.168.10.7:9090/api/v1/ws`）。握手实测返回 `101 Switching Protocols`，连接保持稳定。
- 鉴权（实测）：
  - `Authorization: Bearer <AccessToken>` 头 → `101` ✅
  - `?token=<AccessToken>` query → `101` ✅
  - `?access_token=<AccessToken>` query → `401` ❌（参数名必须是 `token`）
  - 无鉴权 → `401 / 10002`
  - ⚠️ 浏览器原生 `WebSocket` 无法自定义请求头，**前端必须用 `?token=<AccessToken>` query 方式**携带内存 session 的 access token。
- 消息协议（后端 2026-05-29 提供，已确认）：
  - 服务端推送**绝对未读数**（非增量），前端收到后将角标直接置为该值，不做客户端 +1。
  - **无需客户端订阅帧 / 心跳帧**；前端不发送任何应用层消息，只接收服务端推送（连接级 keepalive 由协议层处理）。
  - 统一消息信封 `WSMessage`：

    | 字段 | 类型 | 说明 |
    | --- | --- | --- |
    | `type` | string | 消息类型，按 `type` 分发 |
    | `user_id` | integer | 目标用户 id |
    | `data` | object | 随 `type` 变化的负载 |
    | `timestamp` | integer | Unix 秒级时间戳 |

  - `data` 负载类型：

    | type | data 结构 | 用途 | 归属 |
    | --- | --- | --- | --- |
    | 红点通知（type 字符串待确认） | `{ "un_read_count": int }` | 驱动底部未读角标（绝对值） | **通知模块** |
    | `ban_alert` | `{ "ban_reason": string, "ban_until": string\|null, "message": string }` | 账号封禁弹窗 | 账号/登录态（非通知模块，见 P13） |
    | `account_changed` | `{ "change_type": string, "message": string }` | 账号信息变更（phone / password 等） | 账号/登录态（非通知模块，见 P13） |

  - 示例（封禁）：

    ```json
    { "type": "ban_alert", "user_id": 7,
      "data": { "ban_reason": "...", "ban_until": "2026-02-23T00:00:00Z", "message": "您的账号已被封禁，请联系客服申诉" },
      "timestamp": 1780060880 }
    ```

- 红点通知（`un_read_count`）的 `type` 字符串后端只给了 `ban_alert` 等示例、未给该条值；**前端不依赖它**，改按 `data.un_read_count` 是否存在来辨识红点消息（见 P16）。

### 6. WS 驱动的状态弹窗（封禁 / 账号变更）

`/api/v1/ws` 除红点未读数外，还会推 `ban_alert`、`account_changed`，这两类需在前端**实时弹窗**。按本仓边界它们归账号/登录态（P13），通知模块的 WS 客户端只负责按 `type` 分发、路由给全局弹窗处理器，不自行渲染业务内容；弹窗 UI 与登出跳转由前端实现。文案集中到 `appCopy`（如 `appCopy.accountAlert`），不硬编码。

#### 6.1 `ban_alert` — 封禁弹窗（强制登出）

- 触发：用户在线时被封禁，服务端推 `ban_alert`。
- 展示：模态弹窗，优先用后端 `data.message`（如「您的账号已被封禁，请联系客服申诉」）；并按需呈现 `ban_reason`、`ban_until`。文案与登录时的封禁拦截对齐（`requirements.md` 第 25 / 55 条：「您的账号已被封禁，原因：xxx，封禁至：xxx」）。`ban_until` 为 `null` 表示**永久封禁**，时间位显示「永久」而非空白。
- 行为：弹窗不可随意关闭，仅「去登录 / 我知道了」一个出口；确认后清除内存 session（`clearSession()`）并跳 `/login`；封禁期内不可继续使用。
- 与列表关系：封禁同时会生成一条站内系统通知（`requirements.md` 第 38 条），列表里的 `account_status` 通知是持久记录，本弹窗是实时打断，二者并存、不互相替代。

#### 6.2 `account_changed` — 账号信息变更提示

- 触发：账号凭证被变更（`data.change_type`：`phone` / `password` 等），服务端推 `account_changed`。
- 展示：提示弹窗，呈现后端 `data.message`（安全提醒性质，如「你的手机号 / 密码已变更」）。
- 行为：当前会话凭证可能已失效，确认后清 session 跳 `/login` 要求重新登录；`change_type` 用于区分提示文案。
- `change_type`（`phone` / `password` 等）仅用于切换提示文案，前端按已知值分支、未知值走兜底文案，**不强依赖后端补全枚举**。

## 待解决问题清单

| 编号 | 问题 | 影响 | 建议 |
| --- | --- | --- | --- |
| P1 | ~~列表接口响应 `data` 未定义结构~~ **（已解决）** 外层分页（`list/total/page/size/total_page`）与列表项字段均已用有数据账号实测确认（见接口清单 §1） | — | adapter 按实测字段实现映射 |
| P2 | ~~缺「未读总数」数据源~~ **（已解决）** `GET /api/v1/notifications/unread` 实测返回整数未读数 | — | 直接用该接口作角标基线与 WS 重连基线 |
| P3 | ~~列表项已读字段名未知~~ **（已解决）** 实测列表项已读字段为 `is_read`（boolean），与写接口一致；前端 mock 用 `read_status` | 命名差异 | adapter 统一 `is_read` ↔ `read_status` 映射 |
| P4 | ~~`id` 类型不一致~~ **（已实测确认）** 列表项 `id`、`related_id` 均为 integer，前端 mock 与路由用 string | 拼接 / 写入易错 | adapter 统一 integer ↔ string 处理 |
| P5 | ~~点击落点依赖细分类型语义~~ **（产品已定，关闭）** 落点统一：`related_id!=0` 跳 `/review/{related_id}`，`related_id=0` 不可点击 | — | 按 §1 落点规则实现；`related_type=3` 的 `related_id` 是否为评价 id 留待真机核对，错位则退化为不可点击 |
| P6 | ~~websocket 消息协议未定~~ **（已解决）** 后端确认推**绝对未读数**、消息信封 `WSMessage`、无需订阅 / 心跳帧 | — | 前端按绝对值置角标；仅余红点通知 `type` 字符串枚举待补（接口清单 §5） |
| P13 | `/api/v1/ws` 同一连接还会下发 `ban_alert`（封禁弹窗）、`account_changed`（账号变更），按本仓边界这些属账号/登录态、不属通知模块 | WS 客户端职责需跨模块划分；两类消息均需**实时弹窗** | WS 连接做成共享基础设施，按 `type` 分发；通知模块只消费 `un_read_count`；`ban_alert`（强制登出弹窗）/ `account_changed`（变更提示）按接口清单 §6 实现，封禁弹窗对齐 `requirements.md` 第 25 / 55 条 |
| P7 | 标记已读当前仅本地视觉切换，未调用真实 `PUT` 接口 | 已读状态不持久、跨端不同步 | Phase 5 接入单条 / 批量已读接口并处理失败回滚 |
| P8 | 时间当前用 mock 内置 `time_display` 文案，未按 `created_at` 计算 | 真实数据时间不准 | 接口接入后改为前端按 `created_at` 统一渲染 |
| P9 | 登录态拦截为 stub（`NotificationsClient` 中被注释） | 未登录可进入 | Phase 5 接入 `getSession()`，未登录跳 `/login?redirect=/notifications` |
| P10 | 鉴权透传缺口：受保护接口需 `Authorization: Bearer`，但 `route.ts` 代理只透传 `cookie`/`content-type`，client 也无 PUT helper、不附带 token | 不补则所有受保护通知接口经代理调用必 401 | Phase 3.5：代理转发 `authorization` 头；client 从 `getSession()` 附带 Bearer 并补 `putBackendJson`；401 时 `restoreSession()` 重试一次 |
| P11 | `PUT /{id}` 对不存在 id 仍返回 `200`（无操作幂等），不报 404 | 前端拿不到「通知不存在 / 未改动」反馈 | 可接受（按「不要求格式」）；如需精确反馈，请后端在 `data` 返回受影响条数或对不存在 id 返回错误码 |
| P12 | 测试环境密码账号 `17656192728`(user7) 的 token 被服务端判 `10002 登录身份无效`（TokenVersion 不匹配，短信登录同样失败） | 该账号无法联调，且可能掩盖真实鉴权问题 | 联调统一用短信账号 `13800000001 + 123456`(user3，有 23 条真实通知)；请后端核查 user7 的 TokenVersion 数据 |
| P14 | 未读数接口与列表 `is_read` 数量不一致：`GET /unread` 返回 `1`，但列表 `is_read=false` 多于 1 条 | 低（非前端接入阻塞） | **前端各取所需**：角标用 `/unread` 值、列表项红点用各自 `is_read`，二者独立展示、前端不强求一致；计数是否准确属后端数据正确性，可选地知会后端、不阻塞接入 |
| P15 | 列表项 `sub_type` 实测恒为空 `""`，现有 mock 依赖 `voucher_audit` 等 6 个细分 type 映射手绘图标 | 图标映射需替换依据 | **前端自行辨识、不待后端填 `sub_type`**：图标 / 分类改用 `type`+`related_type` 组合映射（见接口清单 §1 映射表），不再依赖 6 个细分 type 字符串 |
| P16 | WS 红点未读推送在当前测试环境**无法触发观测**（通知生成 worker 疑似未运行），`un_read_count` 推送的 `type` 字符串拿不到 | 无法实测推送原文 | **前端按 payload 形状辨识、不依赖 `type` 字符串**：收到 `WSMessage` 时若 `data.un_read_count` 存在即更新角标；`ban_alert` / `account_changed` 的 `type` 已知。仅余真机联调时抓一次推送做交叉验证（非接入阻塞） |

## 执行记录（2026-05-29）

- 按 Phase 3.5-6 将通知模块从 mock 数据源接入真实 REST + WS 基础通道：
  - `src/app/api/backend/[...path]/route.ts` 代理已转发 `Authorization`，并支持 `PUT` 请求体透传。
  - `src/libs/api/client.ts` 新增鉴权 GET / PUT 通道：从内存 session 附带 Bearer token，遇 `401` / `10002` 时刷新 token 并重试一次。
  - 新增 `src/libs/api/notifications.ts` adapter，覆盖列表、未读数、单条已读、批量已读，负责后端分页字段、`id` / `related_id` string 化、`is_read` → `read_status`、`created_at` 时间展示等映射。
  - `NotificationsClient` 已切换到真实 REST 数据：进入页先恢复登录态，未登录跳 `/login?redirect=/notifications`；列表按当前 Tab 拉第一页；点击可跳转通知时本地乐观已读并调用后端 `PUT`，失败回滚。
  - `NotificationsContext` 的初始状态已从 mock 列表切换为空状态 + 真实未读数写入；底部导航角标继续统一读 context。
  - 新增 `src/libs/notifications/ws.ts` 与 `NotificationsRealtimeBridge`：连接 `ws://<backend>/api/v1/ws?token=<AccessToken>`，重连后先拉 REST 未读基线；收到 `data.un_read_count` 按绝对值更新角标；收到 `ban_alert` / `account_changed` 清 session 并弹不可关闭的账号提示，引导重新登录。
  - 质量门：通知相关单测 `5` 个文件 / `14` 个用例通过；`pnpm run check:types` 通过；本次触碰文件的 `pnpm exec ultracite fix --type-aware --type-check ...` 通过。全量 `pnpm run lint` 仍因 52 个既有格式 baseline 文件失败，本轮通知改动文件不在剩余失败列表中。

- 对真实测试环境 `http://192.168.10.7:9090` 实测通知模块全部接口（鉴权 `Authorization: Bearer`，会话取自短信登录 `13800000000 + 123456`）：
  - `GET /api/v1/notifications/unread` → `200`，`data` 为整数未读数（解决 P2）。
  - `GET /api/v1/notifications?page&size[&type]` → `200`，`data = { list, total, page, size, total_page }`；`type=1/2` 过滤可用；列表项字段因实测账号无数据未取到（P1 仍部分待定）。
  - `PUT /api/v1/notifications/{id}` → `200`；缺 `is_read` → `400 IsRead是必填项`；不存在 id 仍 `200`（记为 P11）。
  - `PUT /api/v1/notifications/batch` → `200`。
  - 未带 token → 全部 `401 / 10002`，鉴权拦截正常。
  - websocket `ws://192.168.10.7:9090/api/v1/ws` 实测握手 `101` 可连：`Authorization: Bearer` 头与 `?token=` query 均可鉴权（`?access_token=` 不行、无 token `401`）；浏览器侧只能用 `?token=` query。连上后 10s 无服务端推送、不响应 `{"type":"ping"}`。
- 后端补充 websocket 消息协议（已并入接口清单 §5 / Phase 6，P6 关闭）：推**绝对未读数**；信封 `WSMessage { type, user_id, data, timestamp }`；`data` 含红点通知 `{ un_read_count }`、`ban_alert`、`account_changed`；**无需订阅 / 心跳帧**。据此新增 P13（同连接的封禁 / 账号变更消息不属通知模块，WS 客户端按 `type` 分发）、接口清单 §6（封禁 / 账号变更弹窗需求，封禁文案对齐 `requirements.md` 第 25 / 55 条）；红点通知的 `type` 字符串枚举待后端补。
- 用有数据账号 `13800000001`(user3，23 条通知) 实测列表项真实结构，关闭 P1 / P3 / P4，更新 P5，并据实测新增：
  - 列表项字段已确认（接口清单 §1）：`id`/`receiver_id`/`sender_id`/`type`/`sub_type`/`title`/`content`/`related_type`/`related_id`/`is_read`/`created_at`；`sub_type` 恒空、`related_type` 实测值 0/1/2/3。
  - P14：`/unread` 返回 `1` 与列表 `is_read=false` 条数不一致，计数口径待后端确认。
  - P15：`sub_type` 为空，前端细分类型 / 图标 / 落点映射缺依据。
  - P16：尝试用「他人评论 / 点赞 user3 的评价」触发 WS 红点推送失败——评论、点赞均未给 user3 生成通知（未读数不变、WS 无推送），REST 标已读也不推送；测试环境疑似未运行通知生成 worker，`un_read_count` 推送的 `type` 字符串拿不到。结论（采纳「前端辨识即可」）：前端按 `data.un_read_count` 形状辨识红点消息，不依赖该 `type` 字符串，故非接入阻塞，真机联调时抓一次做交叉验证即可。
- 据「前端自行辨识、不待后端确认」的决策，将 P5 / P14 / P15 / P16 从「待后端确认」降级为前端自闭环：P5 点击带 `related_id` 跳详情页、由目标页拉数据；P14 角标用 `/unread`、列表红点用 `is_read`，各自独立展示不强求一致；P15/P16 按 `type`+`related_type` 与 payload 形状辨识；并在接口清单 §1 补前端辨识映射表。至此通知模块 REST + WS 接入无外部阻塞。
  - 联调过程中以 actor user15（`13800000002`）对 review 1/2 创建了测试评论与点赞，属测试环境造数据。
- 据实测发现鉴权透传缺口（代理不转发 `Authorization`、client 无 PUT 通道、不附带 token），新增 P10 与 Phase 3.5 前置任务。
- 据实测发现密码账号 token 版本异常，新增 P12。
- 本轮仅更新计划文档，未改动通知模块业务代码。

## 执行记录（2026-05-27）

- 将通知分类从四 Tab（全部 / 系统 / 审核 / 互动）收敛为三 Tab（全部 / 系统含审核 / 互动），与后端 `type`（1-互动 / 2-系统）对齐：
  - `src/content/mock/notifications.ts`：`NotificationTab` 去掉 `'audit'`；`TYPE_TAB` 中 `voucher_audit` / `review_audit` / `shop_status` 改归 `system`；`normalizeTabParam` 去掉 `'audit'` 分支。
  - `src/content/copy.ts`：`notificationsPage.tabs` 删除 `audit`。
  - `src/app/(main)/notifications/_components/NotificationsTabs.tsx`：`TAB_KEYS` 与 `isValidTab` 去掉 `'audit'`。
  - `docs/design/notifications/ui-spec.md`：同步三分类描述、type→tab 映射、URL 参数、状态字段，并注明分态图为四分类时期所绘、待重绘。
- 质量门：`pnpm run check:types`、`pnpm run lint` 通过。
- 新建本阶段计划文档，汇总接口清单、格式参数与待解决问题。
