# 通知模块移动端 UI Spec

```yaml
page:
  name: 通知中心
  purpose: 帮助已登录普通用户查看系统消息、审核结果、店铺处理、账号状态和互动提醒。
  target_user: 已登录的食友前台普通用户
  primary_action: 查看通知列表并进入关联评价、店铺或处理结果详情
  layout_type: mobile_h5

sections:
  - name: 校园插画头图
    component_type: illustration
    priority: high
  - name: 通知分类标签
    component_type: navigation
    priority: high
  - name: 通知列表
    component_type: list
    priority: high
  - name: 通知状态反馈
    component_type: feedback
    priority: medium
  - name: 底部主导航
    component_type: navigation
    priority: high

states:
  normal:
    description: 展示顶部校园插画、全部/系统/互动三个分类、五条通知卡片、未读红点、时间、右侧进入箭头和底部主导航。
  loading:
    description: 保留顶部插画、分类标签和底部导航，列表区域使用与通知卡片等高的圆角骨架屏，不显示额外加载文案。
  empty:
    description: 保留顶部插画、分类标签和底部导航，列表区域显示“还没有新的通知”和辅助文案“审核结果、账号状态和互动提醒会出现在这里”。
  error:
    description: 保留顶部插画、分类标签和底部导航，列表区域居中展示错误标题、说明和“重试”按钮；具体文案见 Data And Copy → Empty/error/loading copy。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-notifications-normal | 用户查看系统消息、审核结果和互动提醒 | `docs/design/notifications/images/mobile-notifications-normal.png` | normal |
| mobile-notifications-loading | 通知列表请求中，避免页面跳动 | `docs/design/notifications/images/mobile-notifications-loading.png` | loading |
| mobile-notifications-empty | 当前分类暂无通知 | `docs/design/notifications/images/mobile-notifications-empty.png` | empty |
| mobile-notifications-error | 通知列表加载失败，用户可重试 | `docs/design/notifications/images/mobile-notifications-error.png` | error |

## Visual Reference

- Reference images:
  - `docs/design/notifications/images/mobile-notifications-normal.png`
  - `docs/design/notifications/images/mobile-notifications-loading.png`
  - `docs/design/notifications/images/mobile-notifications-empty.png`
  - `docs/design/notifications/images/mobile-notifications-error.png`
  - `ready/shiyou-design/mockups/Notifications.png` 作为整体风格底稿，不替代分态图。
  - 注意：现有分态图绘制于「全部/系统/审核/互动」四分类时期；自审核并入系统后实际为三分类（全部/系统/互动），分类标签数量以本 spec 文字与代码实现为准，图片待后续重绘。
- Style notes: 延续食友移动端暖色校园美食社区气质：米白背景、柔和粉色主色、白色圆角通知卡片、轻阴影、顶部校园插画、手绘风通知图标。整体应像可落地的移动 H5 设计稿，不做后台消息中心、冷色 SaaS 面板或营销海报。
- Main visual mood: 轻、可信、友好；通知内容要可扫读，插画只服务品牌氛围，不遮挡信息。

## Data And Copy

- Required notification fields: `id`、`type`、`title`、`content`、`related_id`、`read_status`、`created_at`。
- Static page copy（必须集中收敛到 `src/content/copy.ts` 的 `appCopy.notificationsPage`，禁止散落硬编码）:
  - 页面标题：通知
  - 页面副标题：系统消息与互动提醒
  - Tabs: 全部、系统、互动（审核类通知归入「系统」，与后端 type 分类 1-互动 / 2-系统含审核对齐）
  - 通知卡片右侧"进入详情"图标 aria-label 模板：进入「{title}」详情
  - 不可点击的通知卡片右侧不渲染进入箭头，整卡 aria-label 直接复用 `title`
- Type mapping（含 tab 归属、运行时 SVG 路径、`lucide-react` 降级图标）:

  | type | tab | 运行时 SVG | lucide 降级 | 说明 |
  | --- | --- | --- | --- | --- |
  | `voucher_audit` | 系统 | `/assets/illustrations/notifications/icons/notification-icon-voucher-audit.svg` | `CheckCircle` | 消费凭证审核通过 / 拒绝 |
  | `review_audit` | 系统 | `/assets/illustrations/notifications/icons/notification-icon-review-audit.svg` | `ShieldAlert` | 评价二次审核被拒绝或下架 |
  | `report_result` | 系统 | `/assets/illustrations/notifications/icons/notification-icon-report-result.svg` | `Flag` | 举报处理完毕（产品定义为"平台主动下发"故归"系统"） |
  | `shop_status` | 系统 | `/assets/illustrations/notifications/icons/notification-icon-shop-status.svg` | `Store` | 待确认店铺要求补充信息、合并、驳回或通过 |
  | `account_status` | 系统 | `/assets/illustrations/notifications/icons/notification-icon-account-status.svg` | `Bell` | 账号封禁、账号安全提醒 |
  | `interaction_reply` | 互动 | `/assets/illustrations/notifications/icons/notification-icon-interaction-reply.svg` | `MessageCircle` | 评价收到新回复等互动提醒 |

  Tab 归属遵循产品定义：互动 = 由其他用户行为触发；其余（平台主动下发的系统消息 + 涉及审核流程的凭证 / 评价 / 店铺通知）统一归入「系统」，与后端 `type`（1-互动 / 2-系统含审核）对齐。注意 spec 里 `type` 字段用下划线（如 `voucher_audit`），运行时 SVG 文件名用连字符（如 `voucher-audit`）。
- Click-target mapping（v1 落点）:

  | type | 点击落点 | 卡片是否可点击 | 备注 |
  | --- | --- | --- | --- |
  | `voucher_audit` | `/review/{related_id}` | 是 | 评价已下架由详情页空态展示 |
  | `review_audit` | `/review/{related_id}` | 是 | 二次审核被拒 / 下架由详情页空态展示 |
  | `report_result` | 无 | 否 | v1 不提供独立举报结果页；卡片不可点击、右侧不渲染 `ChevronRight`，文案需自包含"已处理"结论 |
  | `shop_status` | `/store/{related_id}` | 是 | 待确认状态由店铺页空态处理 |
  | `account_status` | `/profile/settings` | 是 | v1 暂未实现具体设置页时回退到 `/profile`，并展示 `comingSoon.profile` |
  | `interaction_reply` | `/review/{related_id}` | 是 | v1 仅跳到帖子，不滚动定位到具体评论 |

- Example data:
  - 消费凭证审核通过：你在“热涛食堂二楼”的评价已获得已验证标识。时间：2 分钟前；未读。
  - 你的评价收到新回复：一只饭团子回复了你：这个番茄肥牛饭真的好吃！时间：18 分钟前；未读。
  - 待确认店铺已通过：你提交的“深夜食堂烧烤”已通过审核，现已可被搜索。时间：昨天；已读。
  - 举报处理结果：你提交的举报已处理，感谢你的反馈。时间：昨天；未读。
  - 账号通知：你的账号在新设备上登录，如非本人操作请及时修改密码。时间：4 小时前；未读。
- Empty/error/loading copy:
  - Empty title: 还没有新的通知
  - Empty description: 审核结果、账号状态和互动提醒会出现在这里
  - Error title: 通知加载失败
  - Error description: 网络请求超时，请检查网络后重试
  - Error action: 重试
  - Loading: 使用骨架屏，不显示额外文案

## Interactions

- Primary flow: 用户从底部导航进入通知中心，默认选中“全部”；点击通知卡片进入关联评价、店铺、举报处理结果或账号状态说明；已读通知不显示未读红点。
- Secondary actions: 切换“系统 / 审核 / 互动”筛选列表；底部导航可切换首页、榜单、发布和我的。
- Validation: 本页不包含输入表单，无本地校验。
- Permissions: 通知中心仅面向已登录普通用户；未登录访问时跳转登录页，登录成功后返回通知中心；只能查看当前用户自己的通知。
- Negative constraints: 不新增“全部已读”“删除通知”“短信推送”“App 推送”“榜单刷新通知”“热度排行榜更新通知”、后台审核材料、消费凭证图片、手机号、举报证据、英文占位文案、桌面导航或深色科技风。

## Layout And Components

- Surface: 390px 宽移动 H5 长屏设计稿，参考输出画布 `1024x1536`，单列滚动，底部固定主导航。
- Responsive rules: 适配 360px-430px 宽度；顶部插画等比缩放，tabs 横向均分，通知标题单行优先、正文最多两行截断，长店铺名可中间截断或换行但不得压缩时间和箭头区域。
- Component behavior:
  - 顶部：使用 `/assets/illustrations/notifications/notification-header-bg.webp` 作为纯背景插画，前端叠加标题"通知"和副标题"系统消息与互动提醒"；背景图只包含女生看手机、校园建筑、树木、道路、奶茶/饮品等氛围元素，不包含菜盘、餐盘、通知铃铛、气泡、红点、未读数量或任何内嵌文字；不在前端叠加 iOS 状态栏 / 9:41 占位条。
  - 分类标签：白色圆角浮层承接头图下沿；三个 tab 均分，选中“全部”为粉色胶囊按钮，其他为灰色文字。
  - 通知卡片：白色圆角卡片，左侧类型图标圆形底；未读红点放在卡片左边缘内侧；中间为标题和正文；右侧为时间与 `ChevronRight`（不可点击的 `report_result` 卡片不渲染 `ChevronRight`，仅展示时间）。
  - 图标色彩：审核通过使用浅绿圆底，互动回复使用浅粉或浅米圆底，店铺状态使用浅黄圆底，举报处理使用浅红圆底，账号通知使用浅蓝圆底。
  - Loading: 列表区展示 4 个白色圆角骨架卡片，每个包含圆形图标骨架、标题短条、正文长条、时间短条。
  - Empty: 列表区居中偏上展示 `/assets/illustrations/notifications/notification-empty-bell.webp` 浅色铃铛插画、标题和辅助文案；插画作为装饰使用 `aria-hidden="true"` 或空 `alt`；不提供发布评价按钮，避免误导通知来源。
  - Error: 列表区居中展示 `/assets/illustrations/notifications/notification-error-bell.webp` 错误插画、错误标题、说明和粉色"重试"按钮；插画作为装饰使用 `aria-hidden="true"` 或空 `alt`；不展示空列表。
  - 底部导航：首页、榜单、发布、通知、我的；发布为居中粉色圆形按钮，通知为当前选中状态。通知角标仅用于底部导航入口：未读数为 `0` 时不显示，`1-99` 时红色角标内显示具体数字，`>99` 时红色角标内显示省略号 `...`；该规则不影响通知列表左侧未读红点。
  - 安全区：底部导航下方保留安全区留白，最后一张通知卡片或状态反馈与底部导航之间保留滚动缓冲。

## Materials And Icons

- Component libraries: 移动 H5 实现优先使用 `antd-mobile` 的 Tabs、List、Skeleton、Toast、Button。
- Header background asset: `/assets/illustrations/notifications/notification-header-bg.webp`；用于通知页顶部纯背景插画，WebP 高清格式，不包含状态栏、标题、副标题、通知铃铛、气泡、红点、未读数量或任何内嵌文字；作为装饰性背景使用 `aria-hidden="true"` 或空 `alt`，文字与功能信息由前端叠加渲染。
- Empty / error illustration assets: `/assets/illustrations/notifications/notification-empty-bell.webp`、`/assets/illustrations/notifications/notification-error-bell.webp`，分别用于空态和错误态主插画，作为装饰使用 `aria-hidden="true"` 或空 `alt`。
- Type icon assets: 通知卡片左侧类型图标优先使用本地 SVG 素材，统一为 `96x96`、`viewBox="0 0 96 96"`、圆形浅色底徽章；六类素材运行时统一放在 `/assets/illustrations/notifications/icons/notification-icon-{voucher-audit,review-audit,report-result,shop-status,account-status,interaction-reply}.svg`；设计稿源文件位于 `docs/design/notifications/images/assets/`，实现前需要把六个 SVG 复制到 `public/assets/illustrations/notifications/icons/` 下。
- Utility icon source: 导航、箭头、发布按钮和空/错误状态线性图标使用现有 `lucide-react`，建议使用 `Bell`、`ChevronRight`、`Home`、`Crown`、`Plus`、`UserRound`。
- SVG usage rules: 类型图标 SVG 可保留设计稿中的固定渐变色，作为 `<img>`、CSS background 或 React SVG 组件使用；渲染尺寸建议 48px，最小不低于 40px，外层不再额外套椭圆或重投影。
- Image and illustration rules: 顶部使用本地 WebP 背景素材，页面文字由前端叠加渲染；通知卡片图标不使用位图功能图标；空/错误状态可用轻量插画或线性图标，不展示真实用户头像、凭证图片、举报材料或后台截图。
- Asset constraints: 不使用 emoji、随机 iconfont/CDN、英文占位文案、不可读小字、深色科技风、强渐变或重投影；所有图标按钮和可点击卡片需有中文可访问名称。

## Implementation Notes

- 本规格只约束前端 UI，不新增 API、后端任务、真实算法或后台能力。
- 前端状态建议维护：`tab: "all" | "system" | "interaction"`、`status: "loading" | "normal" | "empty" | "error"`、`items`、`unreadCountTotal`。
- URL 参数建议保留可分享形式：`?tab=all|system|interaction`，缺省 `tab` 时按 `all` 处理。
- 数据来源：v1 阶段使用 `src/content/mock/notifications.ts` 的 mock 数据（按 spec Required notification fields 与 Type mapping 对齐），不接入后端 API。
- 登录态读取入口：v1 复用 `src/libs/auth/session.ts` 的 `getSession()` / `restoreSession()` 在客户端判断；首次渲染若无法从内存 session 或 refresh-token Cookie 恢复会话，使用 `next/navigation` 客户端跳转 `/login?redirect=/notifications`，登录成功后通过 `redirect` 参数回流。本页面不在 RSC 层做鉴权拦截。后续如抽出统一会话 hook，再替换直接调用。
- 标记已读语义：v1 仅做本地视觉切换——点击进入即在本地 state 中将该通知 `read_status` 置为 `true`、立即取消左侧未读红点；后端真正的"标记已读" API 不在本仓范围。
- Tab 切换：使用本地 state；切换时不重新请求，仅按 `type` 过滤当前已加载列表。
- 列表分页：v1 一次性渲染全部 mock 通知（建议总量 12-16 条，按三个 tab 分布），不引入下拉刷新与无限滚动；总量超过该范围再考虑虚拟列表。
- 时间渲染口径：v1 直接使用 mock 文件里写好的展示文案（如"2 分钟前"、"昨天"、"4 月 10 日"），不在前端按 `created_at` 计算；接入真实接口后再统一改为按 `created_at` 渲染。
- 底部导航角标显示规则：当前未读数 `unread === 0` 不渲染；`1 ≤ unread ≤ 99` 渲染数字；`unread > 99` 视觉文本渲染 `...`。
- 底部导航角标可访问名称规则：保持 `appCopy.mainNav.notificationsBadgeAriaLabel(count: number)` 签名为 `number`，函数内部按 `count > 99` 输出"99+ 条未读通知"，`1 ≤ count ≤ 99` 输出"{count} 条未读通知"；视觉显示与 aria 文案在同一函数里分别格式化，不引入字面量类型。
- 角标数据源：`MainBottomNav` 接收 `unreadCount: number` props 或读取统一 hook，最终来自 mock 通知列表派生（`items.filter((n) => !n.read_status).length`）；现有常量 `NOTIFICATION_BADGE_COUNT = 2` 仅作为联调期 fallback，迁移到 `src/content/mock/notifications.ts`。
- `interaction_reply` 在 v1 仅跳到 `/review/{related_id}`，不做评论锚点定位；如产品在 v1.1 要求"点了就看到那条回复"，再增补 `target_comment_id` 字段、详情页 `?comment={id}` 锚点滚动与高亮。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected mobile H5 surface.
- [x] Covers normal, loading, empty, and error states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Specifies how icons, SVGs, images, illustrations, and component-library assets should be handled.
- [x] Specifies a click-target mapping for each notification type, with `report_result` explicitly non-clickable in v1.
- [x] Specifies client-side auth handling via `getSession()` and `/login?redirect=/notifications`, without server-side authorization checks.
- [x] Does not design ordinary-user notifications for ranking refresh or hot ranking updates.
- [x] Does not expose voucher images, phone numbers, audit evidence, report materials, or backend-only screenshots.
- [x] Generated images and spec describe the same UI.
