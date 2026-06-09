# 前台移动端首页 UI Spec

```yaml
page:
  name: 前台移动端首页
  purpose: 帮助大学城用户快速发现附近可信食堂、校内外商铺和真实评价，并进入搜索、榜单、发布评价等核心路径。
  target_user: 已进入食友前台的大学城学生用户
  primary_action: 浏览推荐评价并点击搜索、榜单或发布入口
  layout_type: mobile_h5

sections:
  - name: 状态栏与品牌头图
    component_type: navigation
    priority: high
  - name: 搜索入口
    component_type: form
    priority: high
  - name: 热门店铺榜与热门评价榜
    component_type: card
    priority: high
  - name: 食友指南与评价发布引导
    component_type: action_bar
    priority: medium
  - name: 帖子分类筛选
    component_type: form
    priority: high
  - name: 推荐评价信息流
    component_type: list
    priority: high
  - name: 底部主导航
    component_type: navigation
    priority: high

states:
  normal:
    description: 首页展示实时定位状态、搜索框、榜单卡片、引导横幅、帖子上方分类 chips、两条以上推荐评价卡片和底部导航。
  loading:
    description: 榜单区与信息流使用圆角骨架屏，保留顶部搜索、分类和底部导航，避免页面跳动。
  empty:
    description: 信息流无内容时保留榜单和引导横幅，下方显示“还没有新的食友评价，去发布第一条吧”与发布按钮。
  error:
    description: 内容加载失败时在信息流位置显示“加载失败，点击刷新”，提供重试按钮，不影响搜索和底部导航；定位失败时继续展示默认位置数据。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-home-normal | 前台用户进入 App 后浏览校园美食评价与快捷入口 | `ready/shiyou-design/mockups/index.png` | normal / loading / empty / error |

## Visual Reference

- Reference images: `ready/shiyou-design/mockups/index.png`
- Style notes: 延续食友移动端的暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角搜索框、轻插画氛围、真实食物/店铺图片、可信评价语气。整体应像可落地的首页设计稿，而不是营销海报。

## Data And Copy

- Required fields: 实时定位状态、搜索关键词入口、店铺榜排行、评价榜用户与点赞、帖子分类筛选、店铺名称、店铺类型、距离、认证状态、评分、人均价格、评价正文、图片、作者、发布时间、点赞数、评论数、收藏入口。
- Example data:
  - 定位：河南医药大学
  - 搜索占位：搜索店铺 / 评价
  - 帖子分类：综合、食堂档口、校内商铺、校外商铺、外卖
  - 热门店铺：热涛食堂二楼 4.8 ¥22/人；熊猫炸鸡 4.7 ¥20/人；沪上阿姨(大学城店) 4.6 ¥16/人
  - 热门评价：芝士奶盖好喝 862；一只饭团子 725；饭饭不犯困 618
  - 推荐评价：热涛食堂二楼，风味档口，距离我380m，已验证，4.8，¥22/人；熊猫炸鸡，校外商铺，距离我180m，已验证，4.7，¥20/人
- Empty/error/loading copy:
  - Empty: 还没有新的食友评价，去发布第一条吧
  - Error: 加载失败，点击刷新
  - Loading: 使用骨架屏，不显示额外文案；定位中显示“定位中...”
  - Location denied: 需要开启定位权限，才能按距离为你排序
  - Location failed: 定位失败，已按上次位置为你展示

## Interactions

- Primary flow: 用户首次进入且无本机学校偏好时先打开底部半屏选择器，可自动定位匹配学校或手动选择学校；已存在学校偏好时直接按当前学校加载首页数据。用户可通过搜索框查找店铺或评价，浏览榜单和引导入口，再点击帖子上方分类 chips 过滤信息流，点击评价卡进入评价详情，点击中间发布按钮进入发布评价流程。
- Secondary actions: 查看更多榜单、点赞、评论、收藏、切换底部导航到榜单/通知/我的。
- Refresh: 首页支持下拉刷新；自动模式刷新时重新定位并重新匹配学校，手动模式刷新时不重新定位，只按当前 `schoolId` 刷新榜单和第一页帖子。触底加载更多只请求下一页帖子，不重新定位。
- Validation: 首页筛选和搜索入口不做输入校验；搜索页再处理空关键词。
- Permissions: 未登录用户可浏览首页内容；点击发布、点赞、评论、收藏时进入登录/授权流程。
- Negative constraints: 不新增参考图中没有的复杂运营弹窗、广告位、桌面导航、英文占位文案或深色科技风；首页不在主内容区展示完整学校切换块，顶部展示当前学校 tab，点击后打开底部半屏选择器；学校上下文作为前台全局偏好保存，请求使用 `schoolId`，展示使用 `schoolName`；底部导航只用于移动端主 App。

## Layout And Components

- Surface: 390px 宽移动端长屏设计图，安全区内单列滚动，底部固定导航。
- Responsive rules: 移动 H5 按 360px-430px 宽度适配；顶部头图和横幅按宽度等比缩放，信息流图片三列在窄屏保持等宽，文字过长两行截断。
- Component behavior:
  - 顶部：状态栏、品牌 Logo（使用 `/assets/brand/shiyou-logo-wordmark.webp`）、副标题“真实评价 · 校园美食社区”和当前学校 tab；点击学校 tab 打开底部半屏选择器。
  - 搜索：白色圆角搜索框，左侧搜索图标，占位“搜索店铺 / 评价”；搜索下方直接进入榜单区，不放菜品/帖子分类标签。
  - 榜单：左右双卡布局，卡片顶部含标题和“更多”，内容限制三行。
  - 引导横幅：左右两块轻量入口，“食友指南”和“分享真实评价”。
  - 帖子分类：横向滚动 chip 放在推荐评价信息流上方，选中“综合”为粉色填充，用于展示未按具体分类筛选的帖子。
  - 信息流：白色评价卡片，店铺缩略图、名称、标签、评分、人均、正文、三张图片、作者与互动数据。
  - 底部导航：首页、榜单、发布、通知、我的；发布为居中的粉色圆形强调按钮，通知显示红点数字。
  - 底部导航尺寸：导航容器需为明显可点击的固定底栏，视觉高度不得显得扁薄；标签、图标与底边之间保留舒适安全区，整体观感接近 iOS 常见 tab bar 的饱满高度。
  - 底部安全区：固定底栏下方需体现安全区留白，避免图标与文字贴边；两侧普通 tab 的图标与文字需要整体上移，不能被中间“发布”按钮压缩得过小。
  - 信息流底部留白：最后一张帖子卡片与固定底部导航之间需要保留明显滚动缓冲区，避免内容视觉上贴近或被底栏遮挡。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected surface instead of forcing desktop layout.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Generated images and spec describe the same UI.
- [x] Bottom navigation has sufficient height, safe-area spacing, and balanced tab hierarchy.
- [x] Final feed card remains clearly separated from the fixed bottom navigation.
- [x] Home uses realtime location and pull-to-refresh instead of an in-page school selector.
