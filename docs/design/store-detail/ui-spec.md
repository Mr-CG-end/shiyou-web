# 店铺详情模块移动 H5 UI Spec

```yaml
page:
  name: 店铺详情模块移动 H5
  purpose: 帮助用户查看店铺或档口的公开基础信息、评分概览、位置说明和真实评价，并从店铺页进入发布评价或评价详情。
  target_user: 微信公众号 H5 内浏览食友的大学生、游客和普通登录用户。
  primary_action: 浏览店铺信息和真实评价，并点击“去评价”发布该店铺评价。
  layout_type: mobile_h5

sections:
  - name: 顶部导航
    component_type: navigation
    priority: high
  - name: 店铺头图与信息摘要
    component_type: card
    priority: high
  - name: 评分数据概览
    component_type: detail
    priority: high
  - name: 店铺信息
    component_type: card
    priority: high
  - name: 热门评价标签
    component_type: list
    priority: medium
  - name: 评价筛选与排序
    component_type: form
    priority: high
  - name: 真实评价列表
    component_type: list
    priority: high
  - name: 筛选半屏面板
    component_type: dialog
    priority: medium
  - name: 登录引导弹层
    component_type: dialog
    priority: high
  - name: 状态反馈
    component_type: feedback
    priority: high

states:
  normal:
    description: 展示店铺头图、店铺名称、类型、校区或位置说明、距离、综合评分、人均消费、可用的公开店铺信息、热门评价标签、评价排序、评价筛选和评价列表。
  loading:
    description: 首次进入或重试加载时保留顶部导航，不显示底部主导航，主体使用贴近真实内容尺寸的骨架屏，不显示随机占位文案。
  empty_reviews:
    description: 店铺可访问但暂无公开评价时，保留店铺基础信息，不显示底部主导航，仅在评价区展示空状态文案；不在空状态块内重复展示“去评价”按钮，主操作仍使用店铺摘要区按钮。
  unavailable:
    description: 店铺 ID 缺失、店铺不存在、店铺下线或不可访问时进入整页空态，隐藏店铺摘要、评价区和底部主导航，仅保留顶部导航的返回入口。
  error:
    description: 网络超时或接口失败时展示错误说明、“重新加载”主按钮和“返回上一页”入口，保留顶部导航，不显示底部主导航，不把服务错误表现为空结果。
  permission:
    description: 游客触发“去评价”等需登录动作时，在当前页之上叠加底部登录引导弹层，主页面保持当前滚动位置和数据。
  filter:
    description: 用户打开半屏筛选面板，在当前页之上叠加排序与筛选确认面板，关闭或取消不改变当前列表。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-store-detail-normal | 默认店铺详情页，展示店铺摘要、公开信息、热门评价标签和真实评价列表 | `docs/design/store-detail/images/mobile-store-detail-normal.png` | normal |
| mobile-store-detail-loading | 店铺信息和评价加载中的骨架屏 | `docs/design/store-detail/images/mobile-store-detail-loading.png` | loading |
| mobile-store-detail-empty | 店铺可访问但暂无公开评价，仅评价区展示空态 | `docs/design/store-detail/images/mobile-store-detail-empty.png` | empty_reviews |
| mobile-store-detail-unavailable | 店铺不存在、下线或不可访问的整页空态 | _暂无设计稿，下次重绘补齐_ | unavailable |
| mobile-store-detail-error | 店铺详情加载失败或网络超时 | `docs/design/store-detail/images/mobile-store-detail-error.png` | error |
| mobile-store-detail-guest-login | 游客点击“去评价”等需登录动作时的登录引导 | `docs/design/store-detail/images/mobile-store-detail-guest-login.png` | permission |
| mobile-store-detail-review-filter | 评价排序和筛选半屏面板 | `docs/design/store-detail/images/mobile-store-detail-review-filter.png` | filter |

### Reference materials

| Asset | Purpose | Reference image |
| --- | --- | --- |
| mobile-store-detail-state-diagram | 店铺详情主状态流转图（设计参考，非屏幕） | `docs/design/store-detail/images/mobile-store-detail-state-diagram.png` |

> Update note: 本次只更新 `ui-spec.md`，不重绘既有设计图。后续实现或重绘时必须以本 spec 为准：评价空态不要在空状态块内重复放“去评价”按钮；错误态的“重新加载”按钮不要带前置图标，“返回上一页”不要带后置箭头/图标；店铺信息卡按可用字段条件展示，不强制四行全部出现；`mobile-store-detail-unavailable` 需要在下一次重绘补齐。

## Visual Reference

- Reference images: `ready/shiyou-design/mockups/Store-Detail-Page.png`, `docs/design/mobile-home/images/mobile-home-normal.png`, `docs/design/search/images/mobile-search-normal.png`, `docs/design/review-detail/images/mobile-review-detail-normal.png`
- Style notes: 延续食友移动端暖色校园美食社区气质，使用米白背景、柔和粉色主操作、白色圆角卡片、轻阴影、真实店铺和食物照片、可信真实评价语气。信息密度高于首页卡片，但仍保持微信 H5 的轻松阅读节奏。
- Scope adjustment: 参考图中的“收藏店铺”“收藏评价”“招牌推荐价格”不进入 v1.0 设计稿；店铺氛围通过店铺照片、公开评价、热门评价标签和评分信息表达。

## Data And Copy

- Required fields:
  - 店铺：店铺 ID、名称、类型、店铺范围、所属学校或位置说明、地址、距离、综合评分、评价数、人均消费、营业时间、确认状态、主图。
  - 评分概览：综合评分、评价数、已验证评价占比、近 30 天新增评价数。
  - 店铺信息：地址、营业时间、位置说明、主营品类、数据更新时间；这些信息不是固定必显项，服务端无值、为空或不适合前台公开时，整行隐藏，不用“暂无”“--”占位。
  - 评价：评价 ID、作者头像、昵称、身份标签、发布时间、距离、验证状态、综合评分、正文摘要、图片数组、点赞数、踩数、评论数；浏览量可由服务端返回用于热度或排序，但不作为 v1 店铺详情评价卡展示项。
  - 热门评价标签：服务端聚合的高频菜品/体验关键词文本数组；前端展示上限 8 个，超出按服务端顺序截断；当前版本仅作为展示 chips，不参与评价筛选。
  - 排序：`sort` 取值 `综合 | 最新`，单选互斥，默认 `综合`。
  - 筛选：`filters.hasImage`（仅看有图）、`filters.verifiedOnly`（仅看已验证），均为布尔，可与排序及彼此正交并存；当前版本不提供品类或标签筛选维度。
- Example data:
  - 店铺名称：热涛食堂二楼
  - 店铺类型：食堂档口
  - 位置：大学城食堂二楼 · 风味档口
  - 地址：河南师范大学东区食堂二楼
  - 距离：距你 380m
  - 评分：4.8
  - 人均：约 22/人
  - 评价数：126
  - 已验证占比：82%
  - 近 30 天新增：18 条
  - 营业时间：10:00 - 21:00
  - 热门评价标签：番茄肥牛饭好吃、出餐快、环境干净、酸梅汤解腻、午饭常去
  - 评价作者：小熊软糖、快乐干饭人、芝士奶盖好喝
  - 评价摘要：番茄肥牛饭绝绝子，酸甜浓郁的番茄汤汁裹着肥牛，拌饭一绝。
- Empty/error/loading copy:
  - Empty reviews title: 还没有公开评价
  - Empty reviews description: 来写下第一条真实体验，帮同学少踩雷。
  - Empty reviews action: 不在评价空状态块内重复展示按钮；用户使用店铺摘要区已有的“去评价”主按钮。
  - Unavailable title: 这家店铺暂时无法查看
  - Unavailable description: 店铺可能已下线或暂不公开，看看其他店铺吧。
  - Unavailable action: 返回上一页（纯文本入口，不带后置箭头或图标）
  - Error title: 店铺详情加载失败
  - Error description: 网络有点慢，点一下重新加载。
  - Retry action: 重新加载（主按钮可保留背景；“纯文本”指按钮内容不带前置图标）
  - Back action: 返回上一页（纯文本入口，不带后置箭头或图标）
  - Login title: 登录后才能继续
  - Login description: 登录后可以发布评价、点赞、评论和举报内容。
  - Login primary action: 去登录
  - Login secondary action: 先看看

## Interactions

- Primary flow: 用户从首页、搜索、排行榜或评价详情进入店铺详情；浏览店铺公开信息和评价列表；点击“去评价”进入发布评价；点击评价卡进入评价详情。
- Secondary actions: 返回上一页、分享店铺、切换评价排序、打开筛选半屏面板、重试加载、从空状态进入发布评价。
- Sort and filter behavior:
  - 评价区标题行只保留右侧“筛选”入口，不在列表上方额外展示 `综合 / 最新 / 有图 / 已验证` 快捷 chips，避免排序项与筛选项在同一排造成语义混淆。
  - 半屏筛选面板承载排序与筛选两类控制：`综合 / 最新` 为排序单选，互斥；`有图 / 已验证` 为筛选独立开关，可与排序及彼此正交并存。面板内的修改为草稿态，仅在点击“确定”后生效；点击“取消”、关闭按钮或遮罩区域不改变当前列表。
  - 默认状态：`sort = "综合"`，`filters.hasImage = false`，`filters.verifiedOnly = false`。
- Validation: 店铺 ID 缺失、店铺不存在、店铺下线或不可访问时进入 unavailable 整页空态；服务错误进入 error；评价为空只影响评价区，不隐藏店铺基础信息；店铺模块不显示底部主导航。
- Permissions: 游客可浏览公开店铺信息和公开评价；游客点击“去评价”时弹出登录引导（店铺详情页内目前不提供点赞、评论、举报等原子动作，相关入口由评价详情页承担）。
- Login follow-through: 登录引导成功登录后跳转到对应店铺的发布评价页（携带 store id 和必要回跳上下文）；用户主动取消（关闭弹层或点击“先看看”）则返回当前店铺详情，保持滚动位置和列表状态。
- Negative constraints:
  - 不包含收藏店铺、收藏评价、想去清单、商家认领、商家官方回复、店内菜单维护、菜品价格表、后台入口、数据看板或管理入口。
  - 不展示消费凭证图片、手机号、审核材料、举报处理进度、后台备注、风控原因或任何非公开隐私字段。
  - 不使用桌面布局、英文占位文案、深色科技风、重渐变背景或大面积装饰光斑。

## Layout And Components

- Surface: 390px 宽移动端长屏设计稿，微信 H5 单列滚动布局，适配 360px-430px 屏宽和底部安全区。
- Responsive rules:
  - 店铺头图 16:9，摘要卡与头图轻微重叠，形成参考图的层次感。
  - 评价列表放在统一白色卡片容器中，单列展示；卡片内部用分割线区分单条评价，图片最多三列缩略图，正文最多两行摘要。
  - 不渲染底部主导航，正文末尾仅保留常规滚动缓冲区和安全区，避免最后一条评价贴底。
  - 半屏筛选面板高度不超过视口 70%，底部确认按钮避开安全区。
- Component behavior:
  - 顶部导航：返回按钮、标题“店铺详情”、分享按钮；不要放更多菜单或后台入口。
  - 店铺摘要：展示主图、店铺名、类型标签、已确认标签、评分、人均、位置与距离；不在头图右下角叠放额外缩略图，避免与评分和主操作抢焦点。
  - 评分数据：四列紧凑数据，分别为综合评分、评价、已验证占比、近 30 天新增。
  - 主操作：只保留“去评价”主按钮；不放收藏按钮。
  - 店铺信息：按服务端返回的可公开字段条件展示地址、营业时间、主营品类、位置说明等信息；不要求四行全部出现。缺失字段整行隐藏，不保留空白行，不显示“暂无”“--”或占位图标；剩余行保持同一列表密度和对齐。
  - 热门评价标签：使用浅粉或浅米色 chips，表达同学评价中高频提到的菜品和体验，不展示价格；最多展示 8 个，仅作展示，不可点击进入筛选。
  - 评价区：使用白色圆角卡片包裹标题行、筛选入口和评价列表；标题“真实评价”，右侧筛选入口；不在标题下方展示快捷 chips。排序单选 `综合 / 最新` 和筛选开关 `有图 / 已验证` 只在半屏筛选面板内出现，且面板内修改需点击“确定”后生效；面板不引入额外维度。评价列表项展示作者、评分、验证状态、正文、图片和互动计数，列表项自身不再叠加独立卡片阴影。
  - Loading: 店铺头图、摘要、评分、信息区、评价卡使用骨架屏；顶部导航保持可见，不被骨架屏覆盖；底部主导航不显示。
  - Empty (评价空态 / `empty_reviews`): 店铺摘要、评分数据和店铺信息维持正常显示，不显示底部主导航，仅在评价区内展示轻量空状态文案；不要在空状态块内再次放“去评价”按钮，避免与店铺摘要区主按钮重复。
  - Unavailable (整页不可访问 / `unavailable`): 隐藏店铺摘要、评分数据、店铺信息、热门评价标签、评价区与底部主导航，仅保留顶部导航；主体居中展示 Unavailable 文案与“返回上一页”入口，不展示过期内容卡片。
  - Error: 主体居中偏上展示错误提示、“重新加载”和“返回上一页”；“重新加载”为主按钮，可保留背景，但按钮内容不带前置 loading/refresh 图标；“返回上一页”为纯文本入口，不带后置箭头或其他图标；不显示底部主导航，不展示过期内容卡片。
  - Guest login: 复用评价详情页的游客登录引导底部弹层组件/模式，文本居中，不使用插画；主按钮“去登录”，次按钮“先看看”。店铺详情只负责传入当前触发场景和回跳地址，不另做一套登录弹层样式。

## Materials And Icons

- Component libraries: 弹层、Toast、按钮、Radio、List 风格交互优先参考 `antd-mobile`；普通线性图标使用 `lucide-react`。
- Icon source and mapping: 返回导航按钮 `ChevronLeft`，分享 `Share2`，评分 `Star`，定位 `MapPin`，时间 `Clock`，主营品类 `Utensils`，筛选 `SlidersHorizontal`，关闭 `X`，登录引导 `LogIn`，点赞 `ThumbsUp`，踩 `ThumbsDown`，评论 `MessageCircle`。错误态操作区的“重新加载”和“返回上一页”不使用图标。
- SVG fallback rules: 仅当 `lucide-react` 和 `antd-mobile` 都没有合适符号时新增本地 SVG React 组件；必须使用 `viewBox`、`currentColor`、可继承尺寸，不硬编码随机颜色。
- Image and illustration rules: 正常态使用真实感店铺和食物照片；加载态不用图片；错误态和空状态可使用轻量图标或极简插画；登录引导不使用插画。
- Asset constraints: 不显示消费凭证、审核材料、举报材料、手机号、后台截图或第三方平台受版权限制的菜单/评分内容。设计稿图片只用于视觉参考，真实实现应使用平台合法授权或用户上传的公开图片。
- Accessibility: 可点击图标按钮必须提供中文 `aria-label`，例如“返回”“分享店铺”“打开筛选”“重新加载”；装饰图标设置 `aria-hidden`。

## Implementation Notes

- 当前 `/store/[id]` 属于店铺详情独立浏览页，不显示主布局底部主导航。
- 建议状态模型：
  - `status: "loading" | "normal" | "empty_reviews" | "unavailable" | "error"`
  - `viewerRole: "guest" | "user"`
  - `sort: "综合" | "最新"`
  - `filters: { hasImage: boolean; verifiedOnly: boolean }`
  - `sheet: null | "login" | "reviewFilter"`
  - 半屏筛选面板内部维护 `draftSort` 与 `draftFilters` 草稿态，仅在“确定”时写回 `sort` 与 `filters`。
- 登录引导弹层应优先复用评价详情页已有的游客登录引导组件或同一抽象组件，保持遮罩、底部圆角面板、关闭按钮、主次按钮、底部安全区和文案层级一致。复用通过 props 注入差异，不复用文案：调用方需传入 `title`、`description`、`primaryActionLabel`、`secondaryActionLabel`、`triggerSource`、`returnTo`，文案不在组件内硬编码；店铺详情场景使用本 spec 中的 Login 文案（`登录后才能继续` / `登录后可以发布评价、点赞、评论和举报内容。`）。
- 前端只消费服务端返回的公开店铺和评价数据；距离排序、评分计算、已验证占比、热度排序、热门评价标签聚合和权限校验由服务端负责。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected mobile H5 surface.
- [x] Covers required states (normal / loading / empty_reviews / unavailable / error / permission / filter).
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Specifies how icons, SVGs, images, illustrations, and component-library assets should be handled.
- [x] Removes bottom navigation from the store-detail route.
- [x] Removes v1.0-out-of-scope收藏、菜单价格、商家认领、商家回复 and backend/admin capabilities.
- [x] Separates `sort` (综合 / 最新) from `filters` (有图、已验证) in the state model and keeps both controls inside the filter sheet.
- [x] Spec text is updated; visual assets pending redraw.
- [ ] Existing images are previous visual drafts; next implementation or redraw must follow the updated spec notes above (含 `mobile-store-detail-unavailable` 待补).
