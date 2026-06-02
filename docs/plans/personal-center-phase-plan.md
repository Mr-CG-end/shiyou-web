---
title: 个人中心模块阶段计划
status: planning
owner: frontend
scope: plans
updated: 2026-06-01
---

# 个人中心模块阶段计划

本文记录前台「个人中心 / 我的」模块的当前完成度、需求边界、阶段任务、接口映射、验证流程设计、插图位置和待后端确认清单。模块入口是底部主导航的「我的」Tab，根路由 `/profile`，实现位于 `src/app/(main)/profile/`，数据 adapter 计划落在 `src/libs/api/profile.ts`。设计依据 `docs/design/personal-homepage/ui-spec.md` 与现有视觉语言。

个人中心只承担前端 UI、表单校验、状态机和接口透传；用户注册/封禁/注销、密码哈希、验证码下发、文件存储、审核由后端负责。模块**主身份是手机号**（登录即手机号），邮箱为附属找回手段。

> **核心判断（2026-06-01 规划）**：个人中心 6 个页面的脚手架已存在，但**全部接本地 mock 路由 `/api/profile*`，类型与后端不符**，且账号安全类页面（设置主页、改密码、换手机、换邮箱）尚未设计实现。本阶段目标为两件事叠加：① 把已有页面从 mock **直接迁移到真实后端接口**（沿用 `search` / `review-detail` 的 `client.ts` adapter 范式）；② 补齐账号与安全相关页面。数据策略已定为**直接接真**，不再保留本地 mock route。Apifox User / Auth 分组接口已通读，疑点已与产品/后端对齐（见「待后端确认清单」），尚无测试环境实测记录。

## 当前完成度

已存在的前端实现（均接 mock，待迁移）：

- 路由与页面：`/profile`（个人主页）、`/profile/edit`（编辑资料）、`/profile/reviews`（我的评价）、`/profile/likes`（我的点赞）、`/profile/settings`（个人设置，**纯占位**）、`/profile/about`（关于食友，已完成静态页）。
- 私有组件集中在 `src/app/(main)/profile/_components/`：`ProfileBrandHeader` / `ProfileUserCard` / `ProfileContentEntries` / `ProfileFunctionsList`（主页四区块）、`EditProfileForm`（编辑资料）、`MyReviewsList` + `MyReviewCard`、`MyLikesList` + `LikedReviewCard`、`ProfileSettingsPlaceholder`（占位）、`ProfileAboutContent`、`ProfileSubpageHeader`（子页通用头）。
- 数据 adapter `src/libs/api/profile.ts` 现请求**本地 mock 路由** `/api/profile`、`/api/profile/reviews`、`/api/profile/likes`，类型来自 `src/types/profile.ts`，与后端字段**完全不一致**。
- 本地 mock route：`src/app/api/profile/route.ts`、`src/app/api/profile/reviews/route.ts`、`src/app/api/profile/reviews/[id]/route.ts`、`src/app/api/profile/likes/route.ts`、`src/app/api/profile/likes/[id]/route.ts`。
- 已知偏差点：
  - `EditProfileForm` 的头像逻辑是「在预设头像里循环切换」，且把 avatar 与昵称/简介/城市一起 PATCH —— 与真实接口不符（真实 `PUT /users/profile` 不收 avatar，头像走单独 multipart 上传）。
  - `ProfileSettingsPlaceholder` 把「修改密码 / 修改邮箱 / 注销」做成灰色禁用入口 +「敬请期待」，无真实逻辑。
- 用户可见中文已走 `appCopy.profilePage`（迁移时继续保持，不新增散落字面量）。

复用基础（不在本模块新建）：

- HTTP 客户端 `src/libs/api/client.ts`：`getBackendJson` / `putBackendJson` / `postBackendJson` / `deleteBackendJson` / `postBackendFormData`，统一 envelope 解析、`Authorization` 注入、401 / `code 10002` 刷新重试。
- 会话：`src/libs/auth/session.ts` 的 `getSession` / `restoreSession` / `clearSession`。
- 验证码 / 人机验证：auth 模块已实现 `graph_captcha`（滑块人机验证）与 `sms_captcha`（发码，scene=login_sms）；**短信 verify、邮箱 send/verify 尚未接线**，本模块新增。
- 首页评价模型：`src/libs/api/home.ts` 的 `BackendReviewItem` / `isBackendReviewListData` / `mapBackendReviewToFeedItem` / `mapBackendPagination` 与 `HomeReviewCard`，供「我的评价 / 我的点赞」列表项复用映射。

## 需求边界与不做事项

明确**不属于**个人中心前端的能力：

- 他人公共主页（`GET /users/profile/{id}`）：本阶段不做。
- 注销账号：前端无对应用户接口（Apifox 仅有后台「申请注销用户」，属管理端），本阶段**不做**，设置页不出现注销入口。
- 邮箱找回账号（`POST /auth/change_phone_by_email`，`security:[]` 的登录态外「丢手机找回」流程）：本阶段**不做**，归属 auth-login-register 模块，本计划仅备注不实现。
- 粉丝 / 关注 / 想去清单 / 用户贡献等级体系 / 商家后台入口（与 `personal-homepage` ui-spec 的 negative constraints 一致）。
- 密码强度后端策略、验证码下发与频控、文件存储与头像处理、用户封禁/注销执行：后端负责，前端只透传与展示错误态。

## 设计风格约束

个人中心所有页面延续现有食友移动端设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/personal-homepage/ui-spec.md` 与参考图 `ready/shiyou-design/mockups/Personal-HomePage.png` 优先，其次 `DESIGN.md` 与 `src/styles/global.css` 的 ShiYou token。
- 暖色校园美食社区气质：米白背景、柔和粉色主色、校园插画头图、白色大圆角卡片、轻阴影、手绘头像。
- 样式优先用 `bg-sy-*` / `text-sy-*` / `border-sy-*` / `rounded-sy-*` / `shadow-sy-*` token；不引入随机 hex、重阴影、玻璃拟态、深色科技风。
- `antd-mobile` 只承接 `Dialog` / `Toast` / `PullToRefresh` 等移动端交互能力；卡片、列表、骨架屏、空 / 错误态继续按现有自定义组件风格实现。
- 子页统一用 `ProfileSubpageHeader`（返回 + 标题 + 可选右槽）；表单页延续编辑资料页的「白圆角卡片 + label + 输入框 + 内联错误」样式与 auth 模块表单观感。

## 页面地图与路由

| 路由 | 页面 | 现状 | 本阶段动作 |
| --- | --- | --- | --- |
| `/profile` | 个人主页：资料卡 + 数据统计 + 内容入口 + 常用功能 | 有，接 mock | 迁真实接口，统计语义对齐 |
| `/profile/edit` | 编辑资料：昵称 / 简介 / 城市 + 头像 | 有，头像逻辑需重做 | 迁真实接口；头像改真实上传 |
| `/profile/reviews` | 我的评价（含删除自有评价） | 有，接 mock | 迁真实接口 + 分页 + 空态插图 |
| `/profile/likes` | 我的点赞 | 有，接 mock | 迁真实接口 + 分页 + 空态插图 |
| `/profile/settings` | 个人设置 / 账号与安全（含退出登录） | **纯占位** | 做成真页，展示安全信息 + 入口 |
| `/profile/settings/password` | 修改密码（手机 / 邮箱验证） | **不存在** | **新增** |
| `/profile/settings/phone` | 修改绑定手机号 | **不存在** | **新增** |
| `/profile/settings/email` | 绑定 / 修改邮箱 | **不存在** | **新增** |
| `/profile/about` | 关于食友 | 已完成静态页 | 不动（可选接入 `GET /contact`） |

「退出登录」是设置页底部按钮 + 二次确认弹窗，不单独成页。设置子页两级路由 `settings/*` 复用 `ProfileSubpageHeader`。

## 接口映射

后端统一 envelope：`{ "code": 200, "message": "成功", "data": ... }`；除部分验证码接口外均需 `bearerAuth`。

| 功能 | 接口 | 备注 |
| --- | --- | --- |
| 个人资料读取 | `GET /api/v1/users/profile` | 返回 id / created_at / nickname / avatar / bio / city / like_count（我点赞数）/ receive_like_count（获赞）/ review_count（评价数） |
| 修改个人信息 | `PUT /api/v1/users/profile` | 仅收 `nickname` / `bio` / `city`，**不含头像** |
| 上传头像 | `POST /api/v1/users/avatar` | `multipart/form-data` 字段 `avatar`；返回 `data: { url }`（**对象**） |
| 我的评价 | `GET /api/v1/users/my_reviews` | 分页 `{ list, total, page, size, total_page }`；**list 项 = 首页 `/api/v1/reviews/` 评价模型（已确认）**，可复用 home mapper |
| 删除我的评价 | `DELETE /api/v1/reviews/{id}` | 复用评价模块已有接口 |
| 我的点赞 | `GET /api/v1/users/my_likes` | 分页结构同上；list 项同评价模型，`user` 可为 null、`user_reaction:1` 表示我已点赞 |
| 修改密码 | `POST /api/v1/users/change_password` | `{ new_password, confirm_password, phone? \| email? }`，**无 code**，靠前置 verify |
| 修改手机号 | `POST /api/v1/users/change_phone` | `{ old_phone, new_phone, new_code }`，自带 code |
| 绑定 / 修改邮箱 | `POST /api/v1/users/bind_email` | `{ email, old_email?, code }`，自带 code；`old_email` 首次绑定可空 |
| 账号安全信息 | `GET /api/v1/users/account_info` | 返回 `{ phone, email, has_password }`；`email: ""` 表示未绑定；`has_password` 切「设置/修改密码」文案 |
| 短信发码 | `POST /api/v1/sms_captcha` | `{ phone, scene }`，scene ∈ { login_sms, change_phone, reset_pwd, vali_phone } |
| 短信校验 | `POST /api/v1/sms_captcha/verify` | `{ phone, code, scene }` |
| 邮箱发码 | `POST /api/v1/email_captcha/send` | `{ email, scene }`；返回 `data: { retry_after }` |
| 邮箱校验 | `POST /api/v1/email_captcha/verify` | `{ email, code, scene }`，scene ∈ { reset_pwd, bind_email, find_phone } |
| 退出登录 | `POST /api/v1/auth/logout` | 之后本地 `clearSession`，跳首页 / 登录 |

统计字段语义对齐（个人主页与编辑头像处复用）：`review_count → 我的评价数`、`receive_like_count → 获赞`、`like_count → 我的点赞`。

## 验证流程设计

后端验证码采用**「先校验验证码（带 `scene`，服务端按 手机/邮箱 + scene 记住验证态）→ 再调动作接口」**模型；错误码 `2011「请先校验邮箱验证码」` 印证。前端**发码与校验必须使用同一 `scene` 字符串**，否则后端判定未验证。改密码场景统一用 **`reset_pwd`**（已与后端确认）。

三类动作的具体编排（注意各动作接口对 code 的处理不同）：

- **修改密码**（`change_password` 不带 code，依赖前置 verify）：
  1. 选验证通道（手机 / 邮箱）→ 发码（`sms_captcha` 或 `email_captcha/send`，scene=`reset_pwd`）。
  2. 输入码 → 校验（`sms_captcha/verify` 或 `email_captcha/verify`，scene=`reset_pwd`）。
  3. 校验通过 → 设新密码（`change_password`：`new_password` + `confirm_password` + `phone`/`email` 标识通道）。
  - 首次「设置密码」与「修改密码」共用此流程，仅页面文案按 `has_password` 布尔切换为「设置 / 修改」。首次设置**同样要求验证**（前端按此设计，待后端确认不冲突）。
- **修改手机号**（`change_phone` 自带 code，无需单独 verify）：
  1. 给**新手机**发码（`sms_captcha`，scene=`change_phone`）。
  2. 直接提交 `change_phone`：`{ old_phone(取自账号安全信息), new_phone, new_code }`。
- **绑定 / 修改邮箱**（`bind_email` 自带 code，无需单独 verify）：
  1. 输入**新邮箱** → 发码到新邮箱（`email_captcha/send`，scene=`bind_email`）。
  2. 直接提交 `bind_email`：`{ email(新), code, old_email? }`。换绑时 `old_email` 由前端从账号安全信息带上；首次绑定留空。

**抽取共享组件**：三个设置子页共用一个「验证码输入区」组件（手机/邮箱输入 + 发码倒计时 + 复用 auth 模块滑块人机验证 + 错误态），集中处理发码频控（`retry_after` / `cooldown_seconds`）与码格式校验，避免在三页重复实现。

## 加载态与插图位置

- **加载态**：统一骨架屏，沿用现有 `ProfileUserCardSkeleton` 等模式（白圆角占位、`animate-pulse`、不布局抖动）。表单页加载用「头部 + 卡片」骨架。
- **配插图（关键空态，📌 需标明的位置）**：
  1. 📌 `/profile/reviews` **我的评价 — 空态**（无评价）：插图 `public/assets/illustrations/profile/profile-reviews-empty-cartoon-b.webp` + 「还没有发布评价，去分享第一条真实体验吧」+ 发布评价按钮。
  2. 📌 `/profile/likes` **我的点赞 — 空态**（无点赞）：插图 `public/assets/illustrations/profile/profile-likes-empty-cartoon-b.webp` + 「还没有点赞过的评价，去逛逛大家的真实体验」。
- **其余一律 icon + 文案（不配插图）**：个人主页资料加载失败（错误态，重试按钮）、各列表错误态与分页加载失败、设置子页的小空态与操作成功/失败反馈（`Toast`）。
- **插图资源**：已就位（上述两张，与 search / notifications / store-detail 等模块插图同放 `public/assets/illustrations/`），按 `next/image` 引用即可，无需占位降级。

## 阶段计划

### Phase 0：规格与边界对齐（本文）

目标：把个人中心作为完整前台模块规划，明确边界、数据策略与待确认清单。

- 通读 Apifox User / Auth 分组接口，确认资料 / 头像 / 我的评价 / 我的点赞 / 改密码 / 换手机 / 换邮箱 / 退出登录的契约与疑点。
- 明确不做：他人主页、注销账号、邮箱找回账号。
- 明确数据策略：直接迁真实接口，删除本地 mock route 与不一致旧类型。

验收：本计划含完整页面地图 / 接口映射 / 验证流程 / 插图位置 / 待确认清单；边界与 `personal-homepage` ui-spec 一致。

### Phase 1：个人主页 + 编辑资料迁真实接口

目标：资料读取与编辑走真实后端。

- 重构 `src/types/profile.ts` 对齐后端字段（camelCase 映射 `created_at→joinDate` 等，`created_at` 格式化为「YYYY 年 M 月加入」，注意时区）。
- 重写 `src/libs/api/profile.ts`：`getProfile()` → `GET /users/profile`；`updateProfile()` → `PUT /users/profile`（仅 nickname/bio/city）；`uploadAvatar(file)` → `POST /users/avatar`（`postBackendFormData`，解析 `data.url`）。复用 `client.ts`，`code !== 200` 与 data 形状不符归一为稳定错误，不抛出。
- `EditProfileForm` 头像逻辑改为真实上传（选图 → 上传 → 用返回 url 预览），移除「预设头像循环切换」与把 avatar 混进 PUT 的逻辑；保存时昵称/简介/城市走 PUT，头像独立上传。
- `ProfileUserCard` 统计区对齐 `review_count` / `receive_like_count` / `like_count` 语义。
- **`next.config.ts` 远程图片白名单**：头像 URL 实测为 **HTTPS**（`https://192.168.10.7:9000/users-avatar/...`），而评价图为 **HTTP**（`http://192.168.10.7:9000/review-images/...`）。当前 `images.remotePatterns` **只允许 http**，会导致头像被 `next/image` 拒绝渲染 → 给 `192.168.10.7:9000` 补 `protocol: 'https'`（http/https 都留）。生产换正式对象存储域名时同步更新（见待确认 P9）。
- 删除 `src/app/api/profile/route.ts`，删除不再使用的旧类型与 mock。

验收：`/profile`、`/profile/edit` 走真实接口；头像（HTTPS）正常渲染；昵称校验（2–20 字、禁特殊符号）与简介（≤150）保留；`pnpm run check:types` 通过；adapter 单测覆盖映射与错误归一。

### Phase 2：我的评价 + 我的点赞迁真实接口

目标：两个列表页走真实分页接口，含删除与空态插图。

- **list 项结构已确认 = 首页评价模型**（真实数据 2026-06-01 已给）。直接**复用 home 的** `BackendReviewItem` / `isBackendReviewListData` / `mapBackendReviewToFeedItem` / `mapBackendPagination`，渲染**复用 `HomeReviewCard`**——与搜索模块同一套路。不再自定义 `ProfileReviewItem` / `ProfileLikedReviewItem` 类型与 `MyReviewCard` / `LikedReviewCard` 组件（迁移后删除）。
- `getMyReviews({page,size})` → `GET /users/my_reviews`；`getMyLikes({page,size})` → `GET /users/my_likes`，分页用 `mapBackendPagination`。
- **home mapper 两处小扩展**（现在真实数据已带这些字段）：
  1. `BackendReviewUser` 增加 `avatar?`，`mapBackendReviewToFeedItem` 用 `user.avatar` 替代当前写死的 `DEFAULT_AUTHOR_AVATAR`（缺省再回退默认头像）——否则真实头像出不来。此扩展同时让首页/搜索也能显示真实头像。
  2. `BackendReviewItem.user_reaction` 类型由 `null` 放宽为 `number | null`（`1`=已赞、`2`=已踩，与 review-detail 枚举一致）。
- **我的评价**：`HomeReviewCard` 本身无删除入口 → 用一个薄包装（卡片 + 删除按钮，或右上角叠加 `Dialog.confirm`）补删除，复用 `DELETE /reviews/{id}`（替换原 mock），删除后本地移除 + `Toast`。
- **我的点赞**：直接复用 `HomeReviewCard`。已知小瑕疵——卡片点赞按钮当前是本地乐观态、初始 `isLiked=false`，对"我的点赞"列表（本就已赞）不会显示成已赞态、也不持久化；如需精确反映「已点赞」并支持取消赞，给 `HomeReviewCard` 增加 `initialReaction` 入参 + 接真实赞/踩接口，列为增强项（不阻塞本期）。
- 触底加载更多（`IntersectionObserver`，复用搜索分页 helper 思路）；下一页失败只显示底部重试不切全页错误态；耗尽显示到底文案。
- 两处空态接入已就位插图（profile-reviews-empty / profile-likes-empty）。
- 删除 `src/app/api/profile/reviews/*`、`src/app/api/profile/likes/*` mock route。

验收：两列表走真实接口与分页；删除闭环；空 / 错误 / 到底态互斥；真实头像/评价图正常渲染（依赖 Phase 1 的 remotePatterns）；adapter 单测覆盖映射、分页、空列表、`code≠200`、fetch 异常。

### Phase 3：账号设置主页 + 修改密码

目标：设置页做成真页，打通改密码（手机 / 邮箱验证）。

- `src/libs/api/profile.ts`（或拆 `account-security.ts`）接入 `GET /users/account_info`，展示手机号 / 邮箱 / 是否已设密码（脱敏显示，如 `138****0001`、`abc***@qq.com` / `email:""`→`未绑定`）。
- 用真实「账号与安全」列表替换 `ProfileSettingsPlaceholder`：修改/设置密码、修改手机号、绑定/修改邮箱、退出登录（注销不出现）。
- 新增 `/profile/settings/password`：通道选择（手机/邮箱）→ 发码 → 校验 → 新密码 + 确认密码；接 `sms/email_captcha (send+verify, scene=reset_pwd)` → `change_password`。
- 抽取共享「验证码输入区」组件（含发码倒计时、人机验证、频控）。
- 密码操作文案按 `has_password` 布尔切「设置密码 / 修改密码」。

验收：设置页展示真实安全信息；改密码全流程在 dev / 测试环境可走通（含发码频控、码错误、两次密码不一致等错误态）；文案走 `appCopy`。

### Phase 4：修改手机号 + 绑定/修改邮箱

目标：补齐两个换绑流程。

- 新增 `/profile/settings/phone`：展示当前手机号 → 输入新手机 → 发码（scene=`change_phone`）→ 提交 `change_phone({old_phone,new_phone,new_code})`，复用共享验证码组件。
- 新增 `/profile/settings/email`：展示当前邮箱状态 → 输入新邮箱 → 发码到新邮箱（`email_captcha/send`，scene=`bind_email`）→ 提交 `bind_email`（换绑带 `old_email`、首次留空）。
- 成功后回刷账号安全信息，`Toast` 反馈。

验收：两流程在 dev / 测试环境可走通；错误态（验证码错误/过期、手机号已存在等）有友好提示；首次绑定与换绑共用 UI。

### Phase 5：退出登录 + 收尾接线

目标：账号闭环与跨页一致性。

- 设置页「退出登录」：二次确认 `Dialog` → `POST /auth/logout` → `clearSession` → 跳首页/登录页；失败也清理本地态兜底。
- 校对个人主页、编辑资料、设置页之间的数据刷新（改昵称/头像后主页同步、换绑后设置页同步）。
- 可选：关于食友接入 `GET /contact`（不阻塞）。

验收：退出登录闭环；资料变更跨页一致；无悬挂的旧 mock 依赖。

### Phase 6：插图、状态、文案与测试收尾

目标：达到可维护、可回归状态。

- 接入两处空态插图，统一加载骨架与错误重试态。
- 用户可见中文全部收口到 `appCopy.profilePage`，无散落字面量（`rg "[一-鿿]" src/app/(main)/profile` 无命中）。
- 清理本次产生 / 遗留的死代码：旧 `@/types/profile` 多余字段、`ProfileSettingsPlaceholder`、`src/app/api/profile/*`、相关 mock fixture 与其测试。
- 新增 / 更新单测：`profile.ts` adapter（资料 / 头像 / 列表分页 / 改密码三步 / 换手机 / 换邮箱 / 退出登录 的映射与错误归一）、共享验证码组件逻辑。

验收：`pnpm run check:types` / `pnpm run test` 通过；本次相关文件定向 `ultracite` 通过；个人中心文案零硬编码。

### Phase 7：测试环境联调

目标：在真实测试环境关闭待确认清单、回归全流程。

- 实测各接口连通性与字段（重点：账号安全新接口、my_reviews / my_likes list 项、头像 multipart、改密码三步、bind_email 首次/换绑）。
- 端到端联调 loading / empty / error / 分页 / 发码频控 / 验证码错误 / 退出登录。
- 移动 H5 真机验收：360 / 390 / 430px 无横向溢出，表单输入法弹起稳定，底部安全区不遮挡。
- 关闭「待后端确认清单」，校准 mapper 与文案。

验收：`pnpm run lint` / `pnpm run check:types` / `pnpm run test`；测试环境完成全流程验证。

## 接口清单与格式参数（关键入参/出参）

后端统一 envelope：`{ code, message, data }`。下列为 Apifox 通读结果，**尚无测试环境实测**。

- `GET /users/profile` → `data: { id, created_at, nickname, avatar, bio, city, like_count, receive_like_count, review_count }`（均必返；空字符串表示未填）。
- `PUT /users/profile` ← `{ nickname?, bio?, city? }`（均可空）；`data` 无实义。
- `POST /users/avatar`（multipart 字段 `avatar`）→ `data: { url }`。
- `GET /users/my_reviews` / `GET /users/my_likes` → `data: { list[], total, page, size, total_page }`。**list 项已确认 = 首页 `/api/v1/reviews/` 评价模型**：`{ id, user{id,nickname,avatar}|null, shop{id,name,address}, content, overall_score, avg_price, images[{id,url,sort_order}], cover_image, tags[{id,name}], verified_status, like_count, comment_count, created_at(相对时间串), user_reaction(null|1|2) }`。复用 home mapper；分页 query（page/size）默认 1/20，最终参数名待实测确认。
- `POST /users/change_password` ← `{ new_password, confirm_password, phone? , email? }`（phone/email 标识本次走哪个通道，二选一；无 code）。
- `POST /users/change_phone` ← `{ old_phone, new_phone, new_code }`。
- `POST /users/bind_email` ← `{ email, old_email?, code }`（`phone` 字段语义「两个取一个」待确认，前端暂不使用）。
- `POST /sms_captcha` ← `{ phone, scene }`，改密码 scene=`reset_pwd`；`POST /sms_captcha/verify` ← `{ phone, code, scene }`。
- `POST /email_captcha/send` ← `{ email, scene }` → `data: { retry_after }`；`POST /email_captcha/verify` ← `{ email, code, scene }`。
- `POST /auth/logout`（bearerAuth）→ `data` 无实义。
- `GET /users/account_info`（bearerAuth）→ `data: { phone: string, email: string, has_password: boolean }`；`email: ""` = 未绑定；实例 `{ "phone": "13800000001", "email": "", "has_password": true }`。

错误码（沿用 auth 模块 `mapBackendError` 并扩展）：`2005` 短信码错/过期、`2006` 短信请求频繁、`2007/2110` 需人机验证、`2011` 请先校验邮箱验证码、`2103` 两次密码不一致、`2104` 新旧密码相同、`2106` 手机号已存在。

## 待后端确认清单

| 编号 | 问题 | 状态 / 结论 | 前端处置 |
| --- | --- | --- | --- |
| P1 | 改密码 scene 命名（`change_password` vs `reset_pwd`） | **已确认 `reset_pwd`** | 发码 / 校验统一 `reset_pwd` |
| P2 | `my_reviews` / `my_likes` 的 list 项字段 | **已确认 = 首页评价模型**（真实数据 2026-06-01） | 复用 home mapper + `HomeReviewCard`；仅分页 query 参数名待实测核对 |
| P3 | `bind_email` 首次绑定 `old_email` 是否必填、`code` 校验新还是旧邮箱 | **已确认 old_email 首次可空**；code 默认校验新邮箱（按此设计） | 换绑带 old_email、首次留空；发码到新邮箱 |
| P4 | 头像接口 `data` 是 string 还是对象 | **已确认对象 `{ url }`** | 按对象解析 |
| P5 | 账号安全信息（手机号 / 邮箱 / 是否已设密码） | **已确认 `GET /users/account_info` → `{phone,email,has_password}`** | 设置页渲染脱敏手机/邮箱（`email:""`=未绑定）与「设置/修改」文案 |
| P6 | 「设置 vs 修改」密码用布尔区分 | **已确认 `has_password`**；首次设置是否也需验证仍按前端「需验证」设计 | 文案按 `has_password` 切换；首次设置走同一验证流程 |
| P7 | `change_phone_by_email`（邮箱找回账号）归属 | **本阶段不做**，归 auth-login-register | 仅备注，不实现 |
| P8 | Apifox 字段名 / schema 待后端补全（P5/P6 落定后） | 待更新 | 以最终 Apifox / 实测为准 |
| P9 | 头像 URL 为 HTTPS、评价图为 HTTP（同 `192.168.10.7:9000`）；生产对象存储正式域名/协议 | 联调期域名已知，生产域名待定 | `next.config` remotePatterns 补 https；生产域名确定后更新 |

## 当前优先级

所有后端契约均已确认（含 `account_info`、my_reviews/my_likes 结构、头像协议）。拆成两份可独立交付的实现计划：**① 数据迁移子系统**（Phase 1–2：资料 / 头像 / 我的评价 / 我的点赞 迁真实接口 + 删除 mock route，`docs/plans/personal-center-data-migration-plan.md`）先行，是基础且最就绪；**② 账号与安全子系统**（Phase 3–5：account_info + 改密码 + 换手机 + 换邮箱 + 退出登录 + 共享验证码组件）随后。两处关键空态插图已就位，直接接入。
