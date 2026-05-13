# 个人主页 UI Spec

```yaml
page:
  name: 个人主页 / 我的
  purpose: 帮助已登录普通用户查看自己的公开资料、评价贡献、获赞情况，并进入个人内容与账号相关功能。
  target_user: 已登录的食友前台普通用户
  primary_action: 查看个人资料与内容入口，进入我的评价或编辑资料
  layout_type: mobile_h5

sections:
  - name: 状态栏与校园品牌头图
    component_type: illustration
    priority: high
  - name: 个人资料摘要卡
    component_type: detail
    priority: high
  - name: 个人数据统计
    component_type: card
    priority: high
  - name: 我的内容入口
    component_type: action_bar
    priority: high
  - name: 常用功能列表
    component_type: list
    priority: medium
  - name: 底部主导航
    component_type: navigation
    priority: high

states:
  normal:
    description: 展示本人头像、昵称、简介、所在城市、加入时间、发布评价数、获赞总数，以及我的评价、我的点赞、获赞情况、编辑资料、个人设置、通知中心和关于食友入口。
  loading:
    description: 保留顶部头图和底部导航，资料卡、统计区、入口卡片和功能列表使用白色圆角骨架屏，避免布局跳动。
  empty:
    description: 用户暂无评价或获赞时，统计数字显示 0，内容入口区显示“还没有发布评价，去分享第一条真实体验吧”，提供发布评价入口。
  error:
    description: 个人资料加载失败时，在资料卡区域显示“个人资料加载失败，点一下重试”，提供重试按钮；底部导航和常用功能入口保持可见。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-personal-home-normal | 本人视角查看个人主页与我的入口 | `ready/shiyou-design/mockups/Personal-HomePage.png` | normal / loading / empty / error |

## Visual Reference

- Reference images: `ready/shiyou-design/mockups/Personal-HomePage.png`
- Style notes: 延续食友移动端“暖色校园美食社区”气质：米白背景、柔和粉色主色、校园插画头图、白色大圆角卡片、轻阴影、手绘头像与食物小图标。整体应像可落地的移动 H5 产品设计稿，不做营销海报或泛 SaaS 仪表盘。
- Main visual mood: 清爽、可信、亲近校园生活；插画只服务品牌氛围，不遮挡主要信息。

## Data And Copy

- Required fields: 头像、昵称、个人简介、所在城市、加入时间、发布评价数、获赞总数、我的评价入口、我的点赞入口、获赞情况入口、编辑资料入口、个人设置入口、通知中心入口、关于食友入口。
- Example data:
  - 昵称：小熊软糖
  - 个人简介：美食治愈一切，认真记录校园里的好味道
  - 所在城市：新乡
  - 加入时间：2026 年 3 月加入
  - 发布评价数：12
  - 获赞总数：128
  - 我的点赞：36 条
  - 通知未读数：2
- Entry copy:
  - 我的评价：查看我发布的所有评价
  - 我的点赞：回看点赞过的评价
  - 获赞情况：看看哪些评价被喜欢
  - 编辑资料：头像、昵称、简介、城市
  - 个人设置：账号与隐私设置
  - 通知中心：审核结果与系统消息
  - 关于食友：真实评价 · 校园美食社区
- Empty/error/loading copy:
  - Empty: 还没有发布评价，去分享第一条真实体验吧
  - Error: 个人资料加载失败，点一下重试
  - Loading: 使用骨架屏，不显示额外文案

## Interactions

- Primary flow: 用户从底部导航进入“我的”，查看资料摘要和统计，点击“我的评价”进入自己发布的评价列表，点击“编辑资料”修改头像、昵称、简介和所在城市。
- Secondary actions: 进入我的点赞、获赞情况、个人设置、通知中心、关于食友；底部导航可切换首页、榜单、发布、通知、我的。
- Validation: 本页不直接编辑表单；编辑资料页再校验昵称 2 至 20 个字符且不含特殊符号，个人简介最多 150 字。
- Permissions: 该设计图为本人视角，展示私有入口；他人访问公开主页时应隐藏我的点赞、获赞情况、编辑资料、个人设置和通知中心。
- Negative constraints: 不展示粉丝数、关注数、想去清单、完整用户贡献等级体系、商家后台入口、英文占位文案、深色科技风、桌面导航或与 spec 无关的功能卡片。

## Layout And Components

- Surface: 390px 宽移动 H5 长屏设计稿，参考输出画布 `1024x1536`，单列滚动，底部固定主导航。
- Responsive rules: 适配 360px-430px 宽度；头图等比缩放，资料卡与入口卡片保持左右安全边距，窄屏下“我的内容入口”可从双列压缩为单列，文字最多两行截断。
- Component behavior:
  - 顶部：iOS 状态栏、食友 ShiYou 品牌字样、副标题“真实评价 · 校园美食社区”，背景为浅色校园道路、教学楼、树木与食物场景插画。
  - 资料卡：白色圆角浮层覆盖头图下沿，左侧圆形手绘头像，右侧昵称“小熊软糖”、城市“新乡”、加入时间“2026 年 3 月加入”、简介，以及右侧进入编辑资料的箭头。
  - 统计区：资料卡底部三列轻分隔数据，分别为“我的评价 12”“获赞 128”“我的点赞 36”，图标使用铅笔、爱心和点赞/记录类图形；不使用星级等级暗示。
  - 我的内容入口：两张暖色浅底入口卡，“我的评价”和“我的点赞”，图标与参考图一致保持柔和拟物感。
  - 常用功能列表：白色圆角列表，依次为“获赞情况”“编辑资料”“通知中心”“个人设置”“关于食友”，每行左侧彩色图标、右侧箭头；通知中心可显示红色未读数字 2。
  - 底部导航：首页、榜单、发布、通知、我的；发布为居中粉色圆形按钮，“我的”为当前选中状态，通知显示未读红点。
  - 安全区：底部导航下方保留安全区留白，最后一行功能与底部导航之间保留滚动缓冲。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected surface instead of forcing desktop layout.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Generated images and spec describe the same UI.
- [x] Does not include followers, following, want-to-go list, or full contribution-level system.
