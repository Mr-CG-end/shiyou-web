# 排行榜模块移动 H5 UI Spec

```yaml
page:
  name: 排行榜模块移动 H5
  purpose: 帮助游客和普通用户快速查看店铺评分榜与帖子热度榜，并通过筛选发现当前更值得参考的校园美食内容。
  target_user: 微信公众号 H5 内浏览食友的大学城学生、游客和普通用户
  primary_action: 在店铺评分榜和帖子热度榜之间切换，并按菜品类别、标签、人均价格、学校和店铺范围筛选
  layout_type: mobile_h5

sections:
  - name: 状态栏与榜单头图
    component_type: navigation
    priority: high
  - name: 主榜切换
    component_type: navigation
    priority: high
  - name: 筛选 Chips 与筛选面板入口
    component_type: form
    priority: high
  - name: 榜单说明与更新时间
    component_type: feedback
    priority: medium
  - name: 店铺评分榜列表
    component_type: list
    priority: high
  - name: 店铺评分榜卡片
    component_type: card
    priority: high
  - name: 帖子热度榜列表
    component_type: list
    priority: high
  - name: 帖子热度榜卡片
    component_type: card
    priority: high
  - name: 榜单状态反馈
    component_type: feedback
    priority: high
  - name: 底部导航
    component_type: navigation
    priority: high

states:
  normal:
    description: 页面展示榜单头图、帖子热度榜/店铺评分榜切换、筛选 chips、更新时间和榜单列表；默认进入帖子热度榜（评价榜）。
  loading:
    description: 首次进入、切换主榜或提交筛选时保留头部、主榜切换和筛选区，列表区域使用贴近真实卡片尺寸的圆角骨架屏，避免布局跳动。
  empty:
    description: 当前榜单和筛选条件下暂无符合条件的数据时，展示“榜单正在积累中，快去发布第一批真实评价吧”，保留筛选入口和主榜切换。
  error:
    description: 榜单加载失败、请求超时或缓存不可用时展示错误提示和“重新加载”按钮，不把服务错误表现为空榜单；榜单刷新任务失败时前台继续展示上一版可用榜单。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-ranking-shop-normal | 展示店铺评分榜默认正常态 | `docs/design/ranking/images/mobile-ranking-shop-normal.png` | normal |
| mobile-ranking-review-normal | 展示帖子热度榜正常态，含“全站热门评价 / 本周精选评价”切换 | `docs/design/ranking/images/mobile-ranking-review-normal.png` | normal |
| mobile-ranking-filter-sheet | 展示筛选半屏面板 | `docs/design/ranking/images/mobile-ranking-filter-sheet.png` | filter |
| mobile-ranking-loading | 展示榜单骨架屏加载态 | `docs/design/ranking/images/mobile-ranking-loading.png` | loading |
| mobile-ranking-empty | 展示当前筛选无榜单数据的空态 | `docs/design/ranking/images/mobile-ranking-empty.png` | empty |
| mobile-ranking-error | 展示榜单加载失败态 | `docs/design/ranking/images/mobile-ranking-error.png` | error |
| mobile-ranking-stale-refreshing | 榜单刷新中，继续展示上一版可用榜单 | `docs/design/ranking/images/mobile-ranking-stale-refreshing.png` | stale_refreshing |

## Visual Reference

- Reference images: `ready/shiyou-design/mockups/List-Page.png`、`docs/design/mobile-home/images/mobile-home-normal.png`、`docs/design/search/images/mobile-search-normal.png`
- Style notes: 延续食友移动 H5 的暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角 chips、轻插画头图、真实食物/店铺图片、可信评价语气。排行榜信息密度高于首页，但仍保持轻松、亲近和可快速扫读。
- Copy adjustment: 主榜文案必须按产品需求使用“店铺评分榜 / 帖子热度榜”，不沿用过时或含糊的“热门店铺榜 / 热门评价榜”。

## Data And Copy

- Required fields:
  - 通用：榜单类型、筛选条件、更新时间、榜单说明、排名、最终分、跳转目标。
  - 店铺评分榜：店铺 / 档口名称、店铺范围、所属学校、校内类型、经营品类、地址或位置说明、综合评分、人均消费、有效评价数、已验证评价占比、高频标签。
  - 帖子热度榜：店铺 / 档口名称、评价作者昵称、评价摘要、首张图片缩略图、发布时间、点赞数、评论数、浏览量、是否已验证消费、热度分。
  - 筛选：菜品类别、标签、人均价格区间、学校、店铺范围、校内类型。
- Example data:
  - 更新时间：更新于 05-15 10:00
  - 主榜：店铺评分榜、帖子热度榜
  - 帖子热度子榜：全站热门评价、本周精选评价
  - 菜品类别：全部、米饭套餐、面食粉类、奶茶咖啡、甜品饮品、夜宵小吃
  - 标签：性价比高、已验证多、夜宵必吃、排队少、适合堂食
  - 人均价格：全部、≤20元、21-50元、51-100元、>100元
  - 学校：全部、河南师范大学、新乡学院、河南科技学院
  - 店铺范围：全部、校内、校外
  - 校内类型：全部、食堂档口、校内商业店铺、校门口小店
  - 店铺示例：松瀚食堂二楼，食堂档口，河南师范大学，二楼风味档口，4.8，¥18/人，评价326，已验证占比72%，标签“米饭套餐”“番茄肥牛饭”“性价比高”
  - 帖子示例：熊猫炸鸡，小熊软糖，2小时前，已验证，点赞128，评论32，浏览1206，热度98.6，摘要“外酥里嫩，酱料超棒，配上年糕和可乐绝了！”
- Empty/error/loading copy:
  - Empty: 榜单正在积累中，快去发布第一批真实评价吧
  - Error title: 榜单加载失败
  - Error body: 网络有点慢，点击刷新再试一次
  - Retry action: 重新加载
  - Stale refreshing: 榜单刷新中，已为你展示上一版结果

## Interactions

- Primary flow: 用户从底部“榜单”进入排行榜，默认查看“帖子热度榜（评价榜）”，并可在“全站热门评价”和“本周精选评价”之间切换；可切换至“店铺评分榜”查看综合评分；用户可打开筛选面板调整条件并应用。
- Secondary actions: 点击店铺评分榜卡片进入店铺详情；点击帖子热度榜卡片进入评价详情；点击“重置”清空筛选；点击“完成”应用筛选。
- Navigation persistence: 从店铺详情或评价详情返回排行榜时，应保留当前主榜、帖子子榜、筛选条件和滚动位置。
- Validation: 筛选条件为空时使用默认全部；切换主榜时保留可共用筛选，不适用的条件置灰或隐藏；请求失败时进入错误态，不清空用户筛选。
- Permissions: 游客和普通用户都可浏览公开榜单；榜单页本身不拦截游客。点赞、评论、发布评价等需要登录的动作不在榜单卡片内直接展开，由目标详情页或发布入口触发登录引导。
- Negative constraints: 不包含跨校榜单、跨城市榜单、实时榜单、个性化榜单、收藏店铺、关注用户、商家认领、商家回复、店内菜单、菜品价格表、后台入口、系统设置、手动刷新排行榜或榜单任务状态。
- Privacy constraints: 前台榜单不得展示消费凭证、用户手机号、审核材料、后台备注、举报信息、风控原因或任何非公开隐私字段。

## Layout And Components

- Surface: 390px 宽移动端长屏设计图，微信 H5 单列滚动布局，适配 360px-430px 宽度和底部安全区。
- Responsive rules: 顶部头图高度随屏宽等比缩放；主榜切换两项均分；帖子子榜为紧凑 segmented control；筛选 chips 横向滚动；榜单卡片单列；底部导航固定；半屏面板高度不超过屏幕 80%，内容可滚动。
- Component behavior:
  - 状态栏与榜单头图：保留 9:41 状态栏，头图为校园与美食插画氛围，标题“榜单”居中。
  - 主榜切换：仅包含“店铺评分榜”和“帖子热度榜”；选中项为粉色文字与短下划线，未选中项灰色。
  - 筛选 Chips：默认展示“全部”“米饭套餐”“食堂档口”“校门口小店”“奶茶咖啡”“夜宵小吃”和“筛选”；选中项粉色底，未选中项白底浅阴影。
  - 榜单说明：店铺评分榜文案为“综合评分、有效评价数、已验证占比和近期热度综合排序”；帖子热度榜文案为“按点赞、评论、浏览、验证消费和时间衰减综合排序”。
  - 店铺评分榜卡片：白色圆角卡片，左侧排名奖牌或圆点，主图 72px-88px，右侧展示店铺名、范围标签、学校/位置、评分、人均、评价数、已验证占比和标签；右侧突出最终分。
  - 帖子热度榜卡片：白色圆角卡片，左侧排名，顶部展示店铺名、作者、发布时间和已验证标识；中部展示摘要和首图；底部展示点赞、评论、浏览；右侧或顶部突出热度分。
  - Loading：列表区域展示 3-4 张骨架卡，保留头部、主榜和筛选区域可见。
  - Empty：主体居中偏上，使用浅粉奖杯/榜单插画，展示空态文案和“去发布评价”弱入口；该入口需要登录态时由发布页处理。
  - Error：主体居中偏上，展示错误文案和粉色“重新加载”按钮；不展示错误榜单或空白页。
  - Stale refreshing：列表顶部展示浅粉提示条“榜单刷新中，已为你展示上一版结果”，原榜单卡片保持可浏览。
  - Bottom navigation：保留首页、榜单、发布、通知、我的；“榜单”高亮，发布按钮居中悬浮；底部安全区不遮挡内容。

## Implementation Notes

- 本规格只约束前台 UI，不新增 API、后端任务、真实算法或后台能力。
- 前端状态建议维护：`rankingType: "shop_score" | "review_hot"`、`reviewSubType: "hot_all" | "weekly_selected"`、`filters`、`status: "normal" | "loading" | "empty" | "error" | "stale_refreshing"`。
- URL 参数建议保留：`type=shop_score|review_hot`、`subType=hot_all|weekly_selected` 和常用筛选参数；缺省 `type` 时按 `review_hot` 处理。
- 排行榜页面优先消费服务端快照或缓存数据；前端不实时扫描全部评价，也不展示后台刷新任务状态。
- 已下线店铺、待确认店铺、待审核/隐藏/删除/举报成立评价不应通过前台榜单数据出现；前端只负责展示服务端返回的公开聚合结果。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected mobile H5 surface.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Covers 店铺评分榜 and 帖子热度榜.
- [x] Covers 全站热门评价 and 本周精选评价 for 帖子热度榜.
- [x] Covers category, tag, price, school, shop scope and campus type filters.
- [x] Distinguishes empty result from loading failure.
- [x] Covers stale-refreshing behavior where previous results remain visible.
- [x] Keeps榜单 available to游客 and普通用户.
- [x] Does not add backend/admin/system setting pages.
- [x] Does not add cross-school, real-time, personalized or merchant features outside v1.0.
- [x] Does not expose privacy or audit-only fields.
- [x] Generated images and spec describe the same UI.
