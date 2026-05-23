# 评价详情页移动 H5 UI Spec

```yaml
page:
  name: 评价详情页移动 H5
  purpose: 展示单条真实美食评价的完整内容、评分明细、店铺信息和评论互动，帮助用户判断是否值得去吃。
  target_user: 微信公众号 H5 内浏览食友的大学生、游客、普通用户和评价作者
  primary_action: 查看评价并进行点赞、踩、评论、回复二级评论、举报或跳转店铺详情
  layout_type: mobile_h5

sections:
  - name: 顶部导航
    component_type: navigation
    priority: high
  - name: 店铺摘要卡片
    component_type: card
    priority: high
  - name: 作者与发布状态
    component_type: detail
    priority: high
  - name: 评价正文与图片
    component_type: detail
    priority: high
  - name: 标签与菜品类别
    component_type: list
    priority: medium
  - name: 评分明细
    component_type: detail
    priority: high
  - name: 店铺信息
    component_type: card
    priority: medium
  - name: 评论与二级回复区
    component_type: list
    priority: high
  - name: 底部互动栏
    component_type: action_bar
    priority: high
  - name: 状态反馈
    component_type: feedback
    priority: high

states:
  normal:
    description: 展示公开评价详情、店铺摘要、作者信息、正文图片、标签、评分明细、店铺入口、一级评论、二级评论和底部互动栏。
  loading:
    description: 首次进入或刷新时保留顶部导航，主体使用贴近真实内容尺寸的骨架屏，评论区使用评论骨架卡。
  empty:
    description: 评论为空时展示“还没有评论，来说说你的看法吧”；评价不存在、已删除、隐藏或举报成立时展示不可访问空态。
  error:
    description: 网络超时、接口失败或登录状态失效时展示明确错误提示和重试/重新登录入口。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-review-detail-normal | 默认详情页，含已验证消费、图片、评分、一级评论和二级评论 | `docs/design/review-detail/images/mobile-review-detail-normal.png` | normal |
| mobile-review-detail-guest-login | 游客点击点赞、踩、评论、回复或举报时的登录引导 | `docs/design/review-detail/images/mobile-review-detail-guest-login.png` | permission |
| mobile-review-detail-commenting | 登录用户发表评论或发表二级回复时的底部输入态 | `docs/design/review-detail/images/mobile-review-detail-commenting.png` | input |
| mobile-review-detail-report-sheet | 登录用户举报评价的半屏面板 | `docs/design/review-detail/images/mobile-review-detail-report-sheet.png` | report |
| mobile-review-detail-owner-delete | 评价作者删除自己评价前的确认弹窗 | `docs/design/review-detail/images/mobile-review-detail-owner-delete.png` | destructive |
| mobile-review-detail-loading | 页面骨架屏 | `docs/design/review-detail/images/mobile-review-detail-loading.png` | loading |
| mobile-review-detail-empty | 评论为空或评价不可访问状态 | `docs/design/review-detail/images/mobile-review-detail-empty.png` | empty |
| mobile-review-detail-error | 加载失败或请求超时状态 | `docs/design/review-detail/images/mobile-review-detail-error.png` | error |

> Update note: 本次只更新 spec，不重绘图片；现有图片仍可作为上一版构图参考。下一次重绘时必须按本 spec 保留二级回复中的“回复 @昵称”，且仅登录引导不放插画/图片。

## Visual Reference

- Reference images: `ready/shiyou-design/mockups/Review-Detail-Page.png`、`docs/design/mobile-home/images/mobile-home-normal.png`、`docs/design/search/images/mobile-search-normal.png`
- Style notes: 延续食友移动 H5 的暖色校园美食社区气质：米白背景、柔和粉色主色、白色圆角卡片、轻阴影、真实食物/店铺图片、友好的头像风格和可信真实评价语气。页面信息密度高于首页卡片，但仍保持轻松、清晰、适合微信内滚动阅读。
- Layout tone: 不做冷感后台页，不做桌面布局；所有操作围绕移动端拇指触达和底部安全区设计。

## Data And Copy

- Required fields:
  - 评价：评价 ID、作者头像、作者昵称、作者身份标签、发布时间、发布状态、正文、图片数组、评分维度、综合评分、标签、菜品类别、人均消费、验证状态、点赞数、踩数、评论/回复数、浏览量、当前用户点赞/踩状态。
  - 店铺：店铺/档口名称、经营品类、店铺范围、所属学校或位置说明、距离、综合评分、人均消费、确认状态、跳转店铺详情入口。
  - 评论：评论 ID、评论者头像、昵称、时间、内容、点赞数、当前用户点赞状态、回复入口、二级回复数组、是否为当前用户发布。
  - 二级回复：回复 ID、回复者昵称、被回复者 ID、时间、内容、点赞数、当前用户点赞状态、回复入口、是否为当前用户发布；UI 不展示被回复者昵称。
- Example data:
  - 店铺：热涛食堂二楼，风味档口，食堂档口，距离我 380m，评分 4.8，¥22/人。
  - 作者：小熊软糖，大二，2 小时前。
  - 正文：点了番茄肥牛饭和酸梅汤！番茄很浓郁，肥牛也很多，米饭粒粒分明，酸梅汤解腻必备。
  - 标签：番茄肥牛饭、分量足、酸甜开胃、性价比高。
  - 一级评论：芝士奶盖好喝：这家番茄肥牛饭我也超爱，汤汁拌饭真的绝。
  - 二级评论：饭饭不犯困 回复 @芝士奶盖好喝：午饭会经常来吃。
  - 展开回复：展开 5 条回复。
- Empty/error/loading copy:
  - 评论空态：还没有评论，来说说你的看法吧
  - 不可访问：这条评价暂时无法查看
  - 登录引导标题：登录后才能互动
  - 登录引导说明：登录后可以点赞、回复和举报评价
  - 登录动作：去登录
  - 删除确认标题：删除评价
  - 删除确认说明：删除后评价将从所有列表移除，相关互动数据也会同步删除
  - 删除动作：确认删除
  - 取消动作：取消
  - 加载失败标题：评价加载失败
  - 加载失败说明：网络有点慢，点击重试再看看
  - 重试动作：重新加载

## Interactions

- Primary flow: 用户从首页、搜索、店铺详情、排行榜或我的点赞进入评价详情；浏览评价内容后可点击底部点赞/踩、评论入口、评论区回复、更多菜单中的举报或作者删除入口，也可点击店铺卡片进入店铺详情。
- 二级评论:
  - 评论区必须支持一级评论和二级评论，最多 2 层，不做无限楼中楼。
  - 一级评论展示头像、昵称、时间、内容、点赞数和“回复”按钮。
  - 二级评论缩进展示在对应一级评论下方，并展示“回复 @昵称”的关系，例如“饭饭不犯困 回复 @芝士奶盖好喝：午饭会经常来吃。”。
  - 二级评论过多时，默认展示前 2 条，并提供“展开 5 条回复”入口；展开后仍保持在当前一级评论下。
  - 点击一级评论或二级评论的“回复”后，底部输入栏进入回复态，placeholder 显示“回复 @昵称”。
- 评价互动:
  - 点赞和踩互斥；再次点击取消当前态；切换时自动取消另一个状态。
  - 评论/回复均可点赞；评论/回复点赞只在当前详情页展示状态和数量，不进入“我的点赞”。
  - 点赞、取消点赞、踩、取消踩失败时提示“操作失败，请稍后重试”，并保留当前状态。
- 输入:
  - 普通评论输入 placeholder 为“说点什么吧...”，回复态 placeholder 为“回复 @昵称”。
  - 评论/回复内容 1-200 字，提交中按钮禁用并显示轻量 loading。
  - 提交失败时保留已输入内容，提示“发送失败，请稍后重试”。
- 权限:
  - 游客可浏览公开评价和评论。
  - 游客触发点赞、踩、评论、回复、举报或删除时，弹出登录引导；登录成功后返回当前评价详情。
  - 用户只能删除自己的回复；设计图优先展示删除后从列表移除的干净状态。
  - 评价作者可删除自己的评价，不提供编辑入口。
- 举报:
  - 通过更多菜单进入半屏举报面板，提供原因选择和补充说明。
  - 原因示例：内容不实、广告营销、辱骂攻击、图片不适、其他。
  - 提交后显示成功反馈，不暴露后台处理状态。
- 删除:
  - 作者点击更多菜单中的“删除评价”后展示确认弹窗。
  - 确认文案必须提示删除后从所有列表移除，相关互动数据同步删除。
- Negative constraints:
  - 不包含收藏店铺、关注用户、关注列表、商家回复、商家认领、店内菜单、推荐菜、菜品价格表、后台入口、消费凭证查看或审核结果详情。
  - 不展示手机号、消费凭证图片、审核材料、举报处理进度、后台备注、风控原因或任何非公开隐私字段。

## Layout And Components

- Surface: 390px 宽移动端长屏设计图，微信 H5 单列滚动布局，适配 360px-430px 屏宽和底部安全区。
- Responsive rules:
  - 顶部导航固定在页面顶部或随微信 H5 常规滚动保持可返回。
  - 内容主体单列排列，卡片宽度随屏幕收缩，左右边距 16px。
  - 图片区最多 9 张；1 张大图满宽，2-4 张使用紧凑网格，更多图片保持等宽宫格。
  - 评论区二级回复在一级评论内容区内缩进，不挤压头像列。
  - 底部互动栏固定在底部，预留安全区，输入态自动上移不遮挡键盘。
- Component behavior:
  - 顶部导航：返回按钮、标题“评价详情”、分享按钮和更多按钮；更多菜单根据角色展示举报或删除评价。
  - 店铺摘要卡片：展示店铺缩略图、店铺名、品类、已验证消费标签、距离、评分和人均消费；点击进入店铺详情。
  - 作者区：展示头像、昵称、身份标签、发布时间；作者本人可在更多菜单看到删除入口。
  - 评价正文与图片：正文优先完整展示；图片使用真实美食和店铺图，支持点击预览的视觉暗示。
  - 标签与菜品类别：使用浅粉色圆角 chips，评价详情页可展示多于首页卡片的标签。
  - 评分明细：按评分维度类型展示已填写项；未填写评分项不展示，不按 0 分或 5 分补齐。
  - 店铺信息：展示店铺名、位置说明和“去店铺”按钮。
  - 评论区：标题“评论 32”，支持“最热 / 最新”切换；一级评论为常规列表，二级回复以浅色内嵌区域呈现。
  - 底部互动栏：左侧评论输入胶囊，右侧点赞、踩、评论数；不展示收藏。
  - 登录引导：使用底部弹层或居中弹窗，主按钮“去登录”，次按钮“先看看”；弹层内不放插画、图片或大面积装饰图，标题、说明和按钮组整体居中。
  - 举报面板：半屏弹层，包含原因单选、补充说明输入、提交按钮和关闭按钮。
  - 删除确认：居中确认弹窗，危险按钮使用红色或强调粉红，取消为次按钮；可按具体视觉需要使用轻量提示图标或小插画。
  - Loading：店铺卡、作者区、正文、图片、评分、评论使用骨架屏，不显示随机占位文字。
  - Empty：评论为空时在评论区内展示空态；评价不可访问时使用整页空态并隐藏底部互动栏；可按具体视觉需要使用轻量空态图标或插画。
  - Error：展示错误说明和“重新加载”按钮，保留顶部返回；可按具体视觉需要使用轻量错误图标或插画。

## Icon Guidelines

- 图标来源：优先使用项目依赖 `lucide-react` 的线性图标；弹窗、Popup、Toast、单选列表、按钮和输入框等交互容器优先使用 `antd-mobile` 组件，不手写交互组件外观。
- 推荐图标映射：返回 `ChevronLeft`，分享 `Share2`，更多 `MoreHorizontal`，点赞 `ThumbsUp`，踩 `ThumbsDown`，评论 `MessageCircle`，发送 `Send`，关闭 `X`，举报 `Flag`，删除 `Trash2`，重试 `RefreshCw`，错误提示 `AlertCircle`，位置 `MapPin`，时间 `Clock`，评分 `Star`。
- 图标样式：常规图标使用 20-24px，`strokeWidth` 约 1.75-2，颜色跟随 `currentColor`；默认态为深灰，主操作/选中态为食友粉色，危险操作为红色系。
- 选中态：点赞、踩、评分星可使用 lucide 图标加 `fill: currentColor` 或组件库状态样式实现；不要引入位图图标。
- 自定义 SVG：仅当 `lucide-react` 和 `antd-mobile` 都没有合适图标时才创建本地 SVG React 组件；SVG 必须使用 `viewBox="0 0 24 24"`、`currentColor`、可继承尺寸，不内联硬编码颜色，不使用外部图片资源。
- 可访问性：纯装饰图标设置 `aria-hidden`；有独立语义或可点击的图标按钮必须提供中文 `aria-label`，如“返回”“分享”“更多操作”“点赞”“举报评价”。
- 禁止项：不要用 emoji 代替功能图标，不使用随机 iconfont/CDN，不为单个按钮临时绘制风格不一致的 SVG，不新增“收藏”星形/心形图标。

## Implementation Notes

- 本规格只约束前台 UI 和设计参考图，不新增后端、后台审核、真实算法或权限系统实现。
- 前端状态建议维护：`status: "normal" | "loading" | "empty" | "error"`、`viewerRole: "guest" | "user" | "owner"`、`interactionState: "none" | "liked" | "disliked"`、`commentSort: "hot" | "latest"`、`composerMode: "comment" | "reply"`。
- 评论树只消费服务端返回的两层结构；前端不得把二级回复再渲染为更深层级。
- 评论和二级回复列表需要展示“回复 @昵称”关系；输入回复态也需要展示被回复对象昵称。
- `verify_status = 2` 时展示“已验证消费”；`0/1/3` 不展示负向公开标识。
- `voucher_url`、`verify_reject_reason`、举报处理信息和审核材料不得进入前台详情 UI。
- 被删除、隐藏、待审核、举报成立或不可访问的评价应进入不可访问空态，不继续展示旧内容。
- 仅登录引导不使用插画或图片，文字与操作按钮直接居中；删除确认、整页空态和错误态可按具体视觉需要使用轻量图标或插画。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected mobile H5 surface.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Covers normal, loading, empty, error, permission, input, report and destructive states.
- [x] Normal state explicitly includes 一级评论 and 二级评论.
- [x] Limits replies to 2 levels and avoids infinite nested threads.
- [x] Displays “回复 @昵称” in second-level replies and reply input state.
- [x] Covers visitor login guidance for protected actions.
- [x] Covers owner delete confirmation without adding edit capability.
- [x] Login guidance avoids illustrations/images and centers text directly.
- [x] Defines icon source and implementation rules using `lucide-react`, `antd-mobile`, and local SVG fallback only when necessary.
- [x] Does not expose voucher images, phone numbers, audit materials, report handling progress or backend fields.
- [x] Does not add收藏、关注、商家回复、店内菜单、推荐菜 or backend/admin features.
- [ ] Existing images are previous draft assets; next redraw must match this updated spec.
