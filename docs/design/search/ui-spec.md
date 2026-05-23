# 搜索模块移动 H5 UI Spec

```yaml
page:
  name: 搜索模块移动 H5
  purpose: 帮助游客和普通用户通过关键词快速查找校园美食评价帖子、店铺和食堂档口，并在不同结果状态下获得清晰反馈。
  target_user: 微信公众号 H5 内浏览食友的大学城学生、游客和普通用户
  primary_action: 输入关键词后默认查看帖子结果，并可切换到店铺结果
  layout_type: mobile_h5

sections:
  - name: 状态栏与搜索输入区
    component_type: navigation
    priority: high
  - name: 搜索历史
    component_type: list
    priority: high
  - name: 结果类型切换
    component_type: navigation
    priority: high
  - name: 筛选排序 Chips
    component_type: form
    priority: high
  - name: 帖子搜索结果列表
    component_type: list
    priority: high
  - name: 帖子结果卡片
    component_type: card
    priority: high
  - name: 店铺结果卡片
    component_type: card
    priority: high
  - name: 搜索状态反馈
    component_type: feedback
    priority: high

states:
  normal:
    description: 用户提交有效关键词后展示搜索框、帖子/店铺切换、当前类型的筛选排序 chips 和结果列表，默认选中“帖子”并展示帖子结果。
  loading:
    description: 提交关键词、切换结果类型或切换筛选时保留顶部搜索框、结果类型切换和筛选区，当前选中类型的结果区用贴近真实卡片尺寸的圆角骨架屏，避免内容跳动。
  empty:
    description: 当前选中类型无结果时展示“暂未找到相关内容，换个关键词试试”，保留搜索框和最近搜索，不展示误导性空卡片。
  error:
    description: 搜索服务不可用或请求失败时展示“搜索服务暂时不可用，请稍后再试”，提供“重新搜索”按钮，不把服务错误表现为空结果。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-search-normal | 展示“番茄肥牛饭”帖子搜索结果，顶部可切换到店铺结果 | `docs/design/search/images/mobile-search-normal.png` | normal |
| mobile-search-suggestions | 用户正在输入或尚未提交搜索时，展示最近搜索 | `docs/design/search/images/mobile-search-suggestions.png` | input / suggestions |
| mobile-search-loading | 搜索请求、切换结果类型或切换筛选时的骨架屏状态 | `docs/design/search/images/mobile-search-loading.png` | loading |
| mobile-search-empty | 当前选中类型有关键词但无匹配结果时的空状态 | `docs/design/search/images/mobile-search-empty.png` | empty |
| mobile-search-error | 搜索服务不可用、超时或网络失败时的错误状态 | `docs/design/search/images/mobile-search-error.png` | error |

## Visual Reference

- Reference images: `docs/design/search/images/mobile-search-normal.png`、`docs/design/search/images/mobile-search-suggestions.png`、`docs/design/search/images/mobile-search-loading.png`、`docs/design/search/images/mobile-search-empty.png`、`docs/design/search/images/mobile-search-error.png`、`docs/design/mobile-home/images/mobile-home-normal.png`
- Style notes: 延续食友移动端暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角搜索框、轻插画氛围、真实食物/店铺图片、可信评价语气。搜索页信息密度可以高于首页，但不能变成冷色后台或通用 SaaS 列表。
- Adjustment note: 当前参考图只作为视觉素材和风格参考；如果图中出现“全部”结果 Tab，后续设计与实现必须按本规格调整为“帖子 / 店铺”两项切换，默认选中“帖子”。

## Data And Copy

- Required fields:
  - 通用：搜索关键词、取消入口。
  - 输入建议与空结果：最近搜索。
  - 正常、加载与错误结果：结果类型切换、当前类型筛选排序。
  - 帖子结果：店铺 / 档口名称、评价作者昵称、评价摘要、综合评分、首张图片缩略图、发布时间、点赞数、踩数、评论数、浏览量、是否已验证消费。
  - 店铺结果：店铺 / 档口名称、店铺范围、所属学校、校内类型、经营品类、地址或位置说明、综合评分、评价数、人均消费、1-2 个关键标签。
- Example data:
  - 搜索关键词：番茄肥牛饭
  - 最近搜索：番茄肥牛饭、熊猫炸鸡、芝士奶盖好喝、食堂二楼
  - 结果类型：帖子、店铺
  - 帖子筛选排序：综合、最新、热度、已验证
  - 店铺筛选排序：综合、评分高、离我近、食堂档口
  - 帖子：松瀚食堂二楼，食堂档口，距离我380m，已验证，4.8，¥22/人；作者“小熊软糖”；发布时间“2小时前”；点赞 128，踩 4，评论 32，浏览 1206
  - 店铺：松瀚食堂二楼，学校食堂 · 中式快餐，河南师范大学，二楼风味档口，4.6，评价 126，¥18/人，标签“番茄肥牛饭好吃”“菜品丰富”
- Empty/error/loading copy:
  - Empty: 暂未找到相关内容，换个关键词试试
  - Error: 搜索服务暂时不可用，请稍后再试
  - Retry action: 重新搜索
  - Loading: 使用骨架屏，不额外展示加载文案

## Interactions

- Primary flow: 用户从首页搜索入口进入搜索页，输入关键词前可查看最近搜索；提交有效关键词后默认进入“帖子”结果；用户可在“帖子”和“店铺”之间切换，并通过当前类型的筛选 chips 调整排序或范围。
- Secondary actions: 点击最近搜索词直接发起搜索；点击清空图标删除最近搜索；点击帖子卡进入评价详情；点击店铺卡进入店铺详情；点击取消返回上一页或首页。
- Validation: 关键词为空时不发起请求，保持输入建议状态；关键词仅空格时按空关键词处理；搜索服务不可用时展示错误状态而不是空状态。
- Permissions: 游客和普通用户都可搜索与浏览公开结果；点击点赞、踩、评论、发布评价等需要登录的动作时，由目标页面或互动组件触发登录引导；搜索页本身不拦截游客。
- Negative constraints: 不包含拼音、错别字纠正、复杂多级排序、地图视图、收藏店铺、关注用户、桌面导航、英文占位文案、营销广告弹窗或后台管理入口。

## Layout And Components

- Surface: 390px 宽移动端长屏设计图，微信 H5 单列滚动布局，顶部搜索区固定在安全区下方但不遮挡内容。
- Responsive rules: 适配 360px-430px 宽度；结果类型切换两项均分宽度；筛选 chips 横向滚动；结果卡片保持单列；帖子图片最多三列等宽展示；过长标题单行截断，摘要最多两行。
- Component behavior:
  - 状态栏与搜索输入区：顶部保留 9:41 状态栏；搜索框白底圆角，左侧搜索图标，输入文字为“番茄肥牛饭”，右侧“取消”。
  - 搜索历史：仅在输入建议状态和空结果换词引导中展示“最近搜索”；正常结果态、加载态和错误态不展示历史区，搜索框下方直接进入结果类型切换。
  - 结果类型切换：仅包含`帖子`、`店铺`两项，默认选中`帖子`；选中项为粉色文字和短下划线，切换区下方使用轻分割线。不得把`全部`作为搜索结果 Tab 或默认态。
  - 帖子筛选排序：横向 chips，默认“综合”粉色描边；可切换“最新”“热度”“已验证”等前端入口，具体排序与过滤口径由服务端负责。
  - 店铺筛选排序：横向 chips，默认“综合”粉色描边；可切换“评分高”“离我近”“食堂档口”等前端入口，具体排序与过滤口径由服务端负责。
  - 帖子卡：白色圆角卡片，顶部含店铺缩略图、店铺名、范围标签、评分和人均；正文突出关键词；下方三张食物图；底部作者头像、昵称、发布时间、点赞、踩、评论、浏览数据。
  - 店铺卡：白色圆角卡片，左侧店铺图，右侧店铺名、认证/范围标签、位置与品类、评分、人均、关键标签和评价数入口；店铺态不展示点赞、踩、评论、浏览等帖子互动统计。
  - Loading：搜索结果区使用 2-3 张当前选中类型的卡片骨架；顶部搜索、结果类型切换与筛选保持可见。
  - Empty：主体居中偏上，使用浅粉搜索插画占位，保留最近搜索，提供“换个关键词试试”的引导。
  - Error：主体居中偏上，使用浅红提示块或插画，展示错误文案和“重新搜索”按钮；不展示结果卡片。

## Implementation Notes

- 本规格只约束前端 UI，不新增 API 或后端能力。
- 前端状态建议维护：`keyword`、`resultType: "posts" | "shops"`、`sort`、`filters`、`status: "suggestions" | "loading" | "normal" | "empty" | "error"`。
- URL 参数建议保留可分享形式：`keyword` 与 `type=posts|shops`；缺省 `type` 时按 `posts` 处理。
- 搜索索引、召回、排序、纠错和距离计算由服务端负责，前端只提供入口、参数传递和状态呈现。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected surface instead of forcing desktop layout.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Reference images are treated as visual material; the spec overrides any outdated three-Tab result layout in the images.
- [x] Keeps search available to游客 and普通用户.
- [x] Distinguishes empty result from search service error.
- [x] Does not add advanced search features outside v1.0.
- [x] Does not use “全部” as a search result Tab.
- [x] Defaults submitted searches to帖子 results.
- [x] Supports switching from帖子 to店铺 results.
- [x] Aligns with the latest requirement of only two result types:帖子 and店铺.
