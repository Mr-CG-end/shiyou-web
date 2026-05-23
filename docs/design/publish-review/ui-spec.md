# 发布评价模块移动 H5 UI Spec

```yaml
page:
  name: 发布评价模块移动 H5
  purpose: 帮助登录用户为一个店铺或档口发布真实图文评价、评分、标签、人均消费和可选消费凭证，并在发布前确认不可编辑风险。
  target_user: 微信公众号 H5 内完成登录的普通用户；游客触发发布时先进入登录引导
  primary_action: 选择评价店铺并提交一条不可编辑的真实评价
  layout_type: mobile_h5

sections:
  - name: 顶部导航
    component_type: navigation
    priority: high
  - name: 店铺搜索与选择
    component_type: form
    priority: high
  - name: 待确认店铺创建表单
    component_type: form
    priority: high
  - name: 评价正文
    component_type: form
    priority: high
  - name: 多维评分
    component_type: form
    priority: high
  - name: 图片上传
    component_type: form
    priority: medium
  - name: 消费凭证上传
    component_type: dialog
    priority: medium
  - name: 标签与菜品类别
    component_type: list
    priority: medium
  - name: 人均消费
    component_type: form
    priority: medium
  - name: 底部提交栏
    component_type: action_bar
    priority: high
  - name: 发布确认与反馈
    component_type: feedback
    priority: high

states:
  normal:
    description: 用户已登录并选择一个店铺后，展示评价主表单、评分、图片、凭证、标签、菜品类别、人均消费和底部提交栏。
  loading:
    description: 店铺搜索、图片上传、凭证上传或评价提交中展示对应区域骨架、进度和禁用态，保留已填写内容。
  empty:
    description: 店铺搜索无结果时展示创建待确认店铺入口；标签或菜品类别为空时展示轻量提示，不阻断发布。
  error:
    description: 表单校验、上传失败、提交失败、重复发布、创建待确认店铺超限、登录失效和接口错误均展示明确反馈，并保留可恢复内容。
```

## Screens

| Screen | Purpose | Reference image | Key states |
| --- | --- | --- | --- |
| mobile-publish-review-store-search | 发布前的通用店铺搜索/选择入口，用于从已有店铺中选择评价对象；底部“没找到店铺？”仅作为创建入口 | `docs/design/publish-review/images/mobile-publish-review-store-search.png` | normal / loading |
| mobile-publish-review-store-empty | 搜索无结果，引导创建待确认店铺 | `docs/design/publish-review/images/mobile-publish-review-store-empty.png` | empty |
| mobile-publish-review-create-pending-store | 创建待确认店铺表单，覆盖校内/校外字段差异 | `docs/design/publish-review/images/mobile-publish-review-create-pending-store.png` | normal / error |
| mobile-publish-review-main-form | 发布评价主表单正常态 | `docs/design/publish-review/images/mobile-publish-review-main-form.png` | normal |
| mobile-publish-review-voucher-sheet | 消费凭证隐私提示与上传成功态 | `docs/design/publish-review/images/mobile-publish-review-voucher-sheet.png` | normal / loading |
| mobile-publish-review-confirm-submit | 发布前不可编辑确认弹窗 | `docs/design/publish-review/images/mobile-publish-review-confirm-submit.png` | confirm |
| mobile-publish-review-submitting | 评价提交中，底部按钮和表单禁用但内容保留 | `docs/design/publish-review/images/mobile-publish-review-submitting.png` | loading |
| mobile-publish-review-success | 发布成功，展示查看评价和返回店铺 | `docs/design/publish-review/images/mobile-publish-review-success.png` | success |
| mobile-publish-review-error-states | 提交失败上下文错误态，保留已填写表单内容并在底部提交区域附近给出单点错误反馈 | `docs/design/publish-review/images/mobile-publish-review-error-states.png` | error |
| mobile-publish-review-guest-login | 游客触发发布评价时复用统一登录引导弹层 | `docs/design/publish-review/images/mobile-publish-review-guest-login.png` | permission |

> Update note 2026-05-20: `mobile-publish-review-voucher-sheet.png` 保留为上一版视觉参考，不重绘；实际实现和后续重绘必须以本 spec 为准。凭证上传成功态不得同时展示“上传成功”和“凭证上传失败”提示，失败文案只出现在凭证失败态或 `mobile-publish-review-error-states` 中。
> Update note 2026-05-20: `mobile-publish-review-guest-login.png` 仅作为发布评价触发登录的视觉参考；实际实现应复用店铺详情/评价详情已有的统一游客登录引导弹层组件，不为发布评价单独做一套卡片。
> Update note 2026-05-20: `mobile-publish-review-error-states.png` 已从错误集合改为单点上下文错误态。实际用户流程一次只展示一个错误，且错误必须贴近触发位置或触发动作展示。
> Update note 2026-05-21: 发布确认和发布成功的顶部状态图标使用本地 SVG 资产。成功图标保持简洁圆形对勾，不使用两侧绿叶装饰；成功页下方“消费凭证待验证”说明卡继续复用消费凭证验证插画。

## Visual Reference

- Reference images: 本模块屏幕图以 `docs/design/publish-review/images/` 中的本地图片为准；跨模块视觉参照为 `docs/design/store-detail/images/mobile-store-detail-normal.png`、`docs/design/review-detail/images/mobile-review-detail-normal.png`
- Style notes: 延续食友移动端暖色校园美食社区气质：米白背景、柔和粉色主操作、白色圆角表单块、轻阴影、真实店铺/食物图、可信真实评价语气。发布表单信息密度高于详情页，但保持单列滚动、清晰分组和拇指可触达。
- Layout tone: 这是移动 H5 工作流，不做桌面布局、后台表格、营销落地页或大面积装饰插画。关键按钮必须避开微信底部安全区。

## Existing Asset Reuse

- Store thumbnails: 优先复用 `public/assets/mock/mobile-home/stores/` 中的 `store-retao-canteen.webp`、`store-panda-fried-chicken.webp`、`store-hushangayi.webp`、`store-canteen-interior.webp`，分别用于店铺搜索列表、店铺摘要卡和发布确认预览。
- Review food photos: 优先复用 `public/assets/mock/mobile-home/food/` 中的 `food-tomato-beef-rice.webp`、`drink-iced-plum.webp`、`food-glazed-fried-chicken.webp`、`food-korean-fried-chicken.webp`，用于评价图片上传示例和内容预览。
- Avatars: 若发布评价入口背景或成功后预览需要作者头像，可复用 `public/assets/mock/mobile-home/avatars/`，不要新增随机头像素材。
- Empty/search illustrations: 发布评价店铺搜索空态统一使用 `public/assets/illustrations/publish-review/store-search-empty.webp`；该素材同时用于 `mobile-publish-review-store-search` 底部“没找到店铺？”卡片和 `mobile-publish-review-store-empty` 居中空态卡片。其他搜索模块仍可复用 `public/assets/illustrations/search/search-empty.webp`。
- Error illustrations: 发布评价错误态优先使用行内错误、Toast、`lucide-react` 图标；如确实需要整页错误图，可复用 `public/assets/illustrations/search/search-error.webp` 或 `public/assets/illustrations/store-detail/store-detail-error-illustration.webp`，不得为单个错误另起一套插画。
- Notification/status icons: 凭证相关轻量图标可参考或复用 `public/assets/illustrations/notifications/icons/notification-icon-voucher-audit.svg` 的视觉风格；普通功能图标仍优先使用 `lucide-react`。
- Publish status illustrations: 发布确认弹窗顶部使用 `public/assets/illustrations/publish-review/publish-confirm-warning.svg`；发布成功页顶部使用 `public/assets/illustrations/publish-review/publish-success-check.svg`。两者作为状态插画使用，优先 `<img>` 引用；成功图标不带绿叶，避免与页面装饰重复。
- Receipt/voucher mock: 消费凭证说明卡使用 `public/assets/illustrations/publish-review/receipt-verify.webp`；脱敏凭证缩略图样例使用 `public/assets/illustrations/publish-review/receipt-redacted-sample.webp`。实现和后续重绘只能使用假数据凭证，并必须遮挡/模糊姓名、手机号、地址、订单号、支付账号、二维码和条形码。
- New asset rule: 只有当以上素材无法覆盖具体场景时才新增素材；新增素材应放入对应 `public/assets/mock/` 或 `public/assets/illustrations/` 分类，不直接散落在组件目录。

## Store Selection

- `mobile-publish-review-store-search` 是发布评价的入口筛选页，面向“我想找一个已有店铺来评价”。它可以展示搜索框、范围/品类筛选、最近发布过、已有店铺搜索结果，以及一个轻量的“没找到店铺？创建待确认店铺”入口。
- `mobile-publish-review-store-search` 不展示“你要创建”的摘要，不展示相似度提示，不承担防重复判断；底部创建入口只负责把用户带到待确认店铺创建表单。

## Data And Copy

- Required fields:
  - 评价对象：店铺/档口 ID、名称、店铺范围、所属学校、校内类型、经营品类、地址、位置说明、距离。
  - 待确认店铺：名称、店铺范围、经营品类；校内时必填所属学校和校内类型；校外时隐藏学校和校内类型；地址、经纬度和位置说明鼓励填写。
  - 评价正文：10-500 字，实时展示已输入字数和剩余字数。
  - 评分：根据店铺类型展示口味、性价比、环境/服务态度/包装/配送速度/出餐速度/卫生感受等维度；至少填写一个，1-5 分，支持 0.5 分。
  - 图片：最多 9 张，JPG/PNG/WEBP，每张不超过 5MB。
  - 消费凭证：可选，一张外卖订单截图、小票照片或支付记录截图；只在发布前上传，发布后不支持补传、替换或删除。
  - 标签与菜品类别：预设标签最多选 5 个；菜品类别选填但需要鼓励选择。
  - 人均消费：选填，正整数，单位元。
- Example data:
  - 店铺：热涛食堂二楼，食堂档口，河南师范大学，东区食堂二楼，距你 380m。
  - 待确认店铺：西门阿姨烤冷面，校外，夜宵小吃，西门夜市第二排。
  - 正文：番茄肥牛饭酸甜浓郁，肥牛给得挺多，汤汁拌饭很香，午饭赶时间也能很快吃上。
  - 评分：口味 4.5、性价比 4、出餐速度 4.5、卫生感受 4。
  - 标签：酸爽开胃、分量十足、出餐快。
  - 菜品类别：米饭套餐。
- Empty/error/loading copy:
  - 搜索占位：搜索店铺或档口名称
  - 搜索空态标题：没找到这个店铺
  - 搜索空态说明：可以先创建待确认店铺，平台确认后会合并到正式店铺。
  - 创建动作：创建待确认店铺
  - 正文占位：写下你真实吃到的味道、分量、环境和踩雷点...
  - 字数提示：已写 128/500 字，至少 10 字
  - 图片失败：图片上传失败，请检查网络后重试
  - 格式失败：不支持该格式 / 图片大小超过 5MB，请重新选择
  - 凭证隐私提示：上传前请遮挡手机号、姓名、宿舍地址、详细配送地址、订单号、支付账号、二维码和条形码。
  - 凭证成功：上传成功；仅用于真实性审核，其他用户不可见。
  - 凭证失败：凭证上传失败，请重试；评价其他内容不受影响。此文案只在失败态展示，不得和“上传成功”同屏出现。
  - 重复发布：您在 30 天内已对该店铺发表过评价
  - 新增超限：今日新增店铺数量已达上限，请明天再试
  - 提交失败：提交失败，请稍后重试
  - 发布确认标题：确认发布评价
  - 发布确认说明：评价发布后不可编辑，请确认内容无误后提交。
  - 成功标题：评价发布成功
  - 成功说明：同学们很快就能看到你的真实体验。
  - 待审核标题：已提交，等待审核
  - 待审核说明：这条评价需要平台确认后公开，处理结果会通过站内通知告知。
  - 凭证待验证说明：消费凭证已提交，审核通过后会展示“已验证消费”标签。
  - 登录引导标题：登录后才能发布评价
  - 登录引导说明：登录后可以发布真实体验、上传消费凭证并管理自己的评价。
  - 登录引导动作：去登录
  - 登录引导次要动作：先看看
  - 登录引导备注：登录成功后会回到当前页面

## Interactions

- Primary flow:
  - 用户从店铺详情“去评价”、首页发布入口或搜索结果进入发布评价。
  - 若未登录，展示统一游客登录引导弹层；登录成功后返回发布评价入口上下文或继续原触发动作。
  - 已登录用户先搜索并选择一个已有店铺；若没有结果，可创建待确认店铺。
  - 用户完成待确认店铺表单后直接进入主表单填写评价，待确认店铺会标记为待确认状态等待平台合并/确认。
  - 选择评价对象后进入主表单，填写正文、至少一个评分项，可选图片、凭证、标签、菜品类别、人均消费。
  - 点击底部“发布评价”后先展示不可编辑确认；确认后提交。
  - 常规提交成功后进入成功反馈页，主按钮“查看评价”，次按钮“返回店铺”。
  - 若服务端因多次被举报、信誉异常或其他风控/审核规则返回待审核状态，则进入待审核反馈页；不展示“查看评价”，保留“返回店铺”。
- Secondary actions:
  - 返回上一页、清空搜索词、删除单张图片、重试单张图片上传、移除凭证、重新上传凭证、关闭弹层、取消发布确认。
  - 标签超过 5 个时阻止新增并提示“最多选择 5 个标签”。
  - 凭证上传失败后，用户可继续重试，也可不上传凭证并继续提交；失败提示只在失败态展示，用户重试成功后立即移除失败提示。
- Validation:
  - 未选择店铺时不能进入主表单或提交，提示“请选择要评价的店铺”。
  - 正文少于 10 字时底部提交按钮禁用或点击后 inline 提示；超过 500 字禁止继续输入或显示错误。
  - 至少填写一个评分项；未填写评分项不参与综合评分，也不按 0 或 5 计算。
  - 人均消费只允许正整数。
  - 图片格式和大小只拦截问题图片，已选的其他图片保留。
  - 同一用户对同一店铺 30 天内重复发布时禁止提交。
  - 同一用户 24 小时内创建待确认店铺超过 5 个时禁止继续创建。
- Permissions:
  - 游客只能浏览公开内容；触发发布评价时展示统一游客登录引导弹层。
  - 普通登录用户可发布评价和上传可选消费凭证。
  - 前台不提供评价编辑入口；发布成功后只能查看或返回店铺，误发只能后续从评价详情删除。
- Negative constraints:
  - 不包含评价编辑、补传凭证、替换已发布凭证、公开展示消费凭证、收藏店铺、关注用户、商家回复、菜单价格、后台审核入口、审核材料、举报处理、手机号或隐私字段。
  - 不使用英文占位文案、深色科技风、重渐变背景、大面积装饰光斑、emoji 功能图标或随机 iconfont。

## Layout And Components

- Surface: 390px 宽移动端长屏设计稿，微信 H5 单列滚动布局，适配 360px-430px 屏宽和底部安全区。
- Responsive rules:
  - 顶部导航高度约 48px，左侧返回，标题居中或左对齐为“发布评价”。
  - 内容区左右边距 16px，表单块间距 12-16px，长表单底部预留固定提交栏高度加安全区。
  - 底部提交栏固定在底部，背景为半透明米白或白色，主按钮高度 48px，禁用态降低对比度。
  - 店铺搜索列表单列卡片展示；图片上传区使用 3 列宫格，保持稳定方形尺寸。
  - 凭证隐私提示使用底部 Popup，高度不超过视口 72%，底部动作按钮避开安全区。
  - 发布确认使用居中 Dialog；登录引导复用店铺详情/评价详情已有的游客登录引导底部 Popup 样式，保持遮罩、底部圆角面板、关闭按钮、主次按钮、底部安全区和文字层级一致。
- Component behavior:
  - 店铺搜索：顶部搜索框、范围/品类筛选、最近发布过、已有店铺结果卡和轻量“没找到？创建待确认店铺”入口；这是通用选择页，不展示“可能已经有这个店铺”的强提示。
  - 搜索空态：居中偏上文本块，主按钮“创建待确认店铺”；插画使用 `public/assets/illustrations/publish-review/store-search-empty.webp`，不要在两个页面分别生成不同空态图。
  - 待确认店铺表单：店铺范围用 segmented/radio；校内时显示学校和校内类型选择；校外时隐藏这两项。
  - 主表单：店铺摘要固定在表单顶部；正文 textarea 带字数；评分项按店铺类型显示半星控件；标签和菜品类别为 chips；人均消费为数字输入。
  - 图片上传：上传中显示局部进度/遮罩；失败图片展示重试和删除，不清空其他表单字段。
  - 凭证上传：入口卡说明“选填，提高可信度”；弹层内先展示隐私提醒，再展示上传按钮或已选凭证缩略图；不展示真实隐私细节。
  - 凭证上传成功态：只展示已上传缩略图、状态“上传成功”和说明“仅用于真实性审核，其他用户不可见”；如保留上传入口，应弱化为“重新上传”或“更换凭证”的次级操作，不再同时展示大面积“添加小票或截图”占位区。
  - 凭证上传失败态：展示“凭证上传失败，请重试；评价其他内容不受影响”，并提供“重试”和“不上传凭证”操作；不得同时展示成功状态、成功图标或“上传成功”文案。
  - 发布确认：标题、不可编辑说明、摘要信息、主按钮“确认发布”、次按钮“再检查一下”；顶部状态图标使用 `public/assets/illustrations/publish-review/publish-confirm-warning.svg`。
  - 提交中：页面上方保留表单内容，底部按钮变为“发布中...”，全局轻遮罩或按钮 loading 禁止重复提交。
  - 成功页：轻量成功图标、标题、说明、按钮“查看评价”和“返回店铺”；只有已上传消费凭证且处于待验证状态时，才展示凭证待验证说明卡并复用 `public/assets/illustrations/publish-review/receipt-verify.webp`；未上传凭证时不展示“未验证”或类似负向说明；顶部状态图标使用 `public/assets/illustrations/publish-review/publish-success-check.svg`，不带绿叶装饰；不展示“编辑评价”。
  - 待审核反馈页：仅当服务端或 mock 明确返回评价待审核状态时展示，标题使用“已提交，等待审核”，说明处理结果会通过站内通知告知；不展示“查看评价”，保留“返回店铺”。
  - 错误态：真实界面不得把多个错误状态堆在同一页面；一次只展示当前触发的一个错误，并保留用户已填写内容。
  - 图片上传失败：在对应图片缩略格或上传区内展示失败状态，提供“重试”和“删除”；不跳转到独立错误页，不影响其他已上传图片。
  - 凭证上传失败：在凭证弹层或凭证入口卡内展示失败提示，提供“重试”和“不上传凭证”；不和“上传成功”同屏出现。
  - 提交失败：保留发布表单内容，在底部提交栏附近或 Toast/Dialog 展示“提交失败，请稍后重试”，提供“重新提交”。
  - 30 天重复发布：作为提交前阻断或接口返回后的单一拦截态展示，提示“您在 30 天内已对该店铺发表过评价”，提供“查看已发布评价”或“返回店铺”。
  - 今日新增店铺已达上限：只在创建待确认店铺流程展示，提示“今日新增店铺数量已达上限，请明天再试”，提供“返回选择店铺”。
  - 错误态参考图：`mobile-publish-review-error-states.png` 展示提交失败这一种上下文错误；其他错误只在对应位置按同样规则单点呈现，不再绘制错误集合页。
  - Guest login: 复用店铺详情/评价详情的统一游客登录引导组件；发布评价只传入触发来源、登录成功回跳地址和必要文案，不新增独立卡片、独立动效或独立插画。推荐文案为标题“登录后才能发布评价”，说明“登录后可以发布真实体验、上传消费凭证并管理自己的评价。”，主按钮“去登录”，次按钮“先看看”，备注“登录成功后会回到当前页面”。

## Materials And Icons

- Component libraries: 弹层、Toast、Dialog、Input、Textarea、Button、Radio、Selector、List 风格交互优先参考 `antd-mobile`；普通线性图标使用 `lucide-react`。
- Icon source and mapping: 返回 `ChevronLeft`，搜索 `Search`，关闭 `X`，店铺 `Store`，位置 `MapPin`，评分 `Star`，图片上传 `ImagePlus`，凭证 `ReceiptText`，提示 `Info`，错误 `AlertCircle`，成功 `CheckCircle2`，重试 `RefreshCw`，删除图片 `Trash2`，确认提交 `Send`，登录 `LogIn`。
- SVG fallback rules: 普通功能图标仅当 `lucide-react` 和 `antd-mobile` 都没有合适符号时新增本地 SVG React 组件；必须使用 `viewBox`、`currentColor`、可继承尺寸，不硬编码随机颜色。发布确认/成功这类顶部状态插画可使用带固定渐变色的独立 SVG 资产，作为图片资源引用，不作为通用 icon 组件复用。
- Image and illustration rules: 正常态优先复用 `public/assets/mock/mobile-home` 下已有真实感店铺和食物缩略图；图片上传区使用已有食物图或用户已选食物图占位；凭证缩略图必须是假数据并做模糊/遮挡处理，且不得出现手机号、姓名、地址、订单号、二维码或条形码；登录引导复用统一组件且不使用大插画；发布评价店铺搜索空态统一复用 `public/assets/illustrations/publish-review/store-search-empty.webp`；发布成功顶部图标不得包含绿叶，避免与页面背景装饰重复。
- Asset constraints: 不显示真实消费凭证、审核材料、举报材料、手机号、支付账号、宿舍地址、后台截图或第三方平台受版权限制的菜单/评分内容。设计稿图片只用于视觉参考，真实实现应使用平台合法授权、已有 mock 素材或用户上传的公开图片。
- Accessibility: 可点击图标按钮必须提供中文 `aria-label`，例如“返回”“清空搜索”“删除图片”“重新上传凭证”“关闭弹层”；装饰图标设置 `aria-hidden`。

## Implementation Notes

- 建议状态模型：`viewerRole: "guest" | "user"`、`step: "storeSearch" | "pendingStore" | "reviewForm" | "success" | "pendingAudit"`、`submitStatus: "idle" | "confirming" | "submitting" | "success" | "pending_audit" | "error"`、`voucherStatus: "none" | "uploading" | "uploaded" | "failed"`。
- `voucherVerifyStatus = "pending"` 或等价凭证待验证状态时，成功页展示“凭证待验证”；未上传凭证时展示普通发布成功，不展示“未验证”或类似负向标识。
- `submitStatus = "pending_audit"` 只由服务端或 mock 明确返回，通常来自多次被举报、信誉异常或其他风控/审核规则；前端不根据本地表单内容自行推断该状态。
- 待确认店铺确认状态不作为发布评价流程内的必显 UI 信息；发布流程只保证评价关联到一个店铺/档口对象。
- `voucherStatus = "uploaded"` 和 `voucherStatus = "failed"` 互斥；同一弹层或同一卡片不得同时展示上传成功和上传失败提示。
- 图片和凭证上传失败均不得清空正文、评分、标签、人均消费和已成功上传图片。
- 发布成功后不进入编辑页；任何设计图不得出现“编辑评价”“补传凭证”“替换凭证”。
- 登录引导弹层应复用店铺详情/评价详情的统一游客登录引导组件或同一抽象组件；发布评价模块只负责配置 `trigger = "publishReview"`、`returnTo`、标题、说明和按钮文案。
- 错误状态应按上下文单点呈现，不建立“发布前请检查”式错误汇总页；`mobile-publish-review-error-states.png` 只展示提交失败这一种错误。
- 实现发布评价相关 mock 数据时优先引用 `public/assets/mock/mobile-home` 和 `public/assets/illustrations` 中已有素材；店铺搜索空态固定引用 `public/assets/illustrations/publish-review/store-search-empty.webp`，发布确认固定引用 `publish-confirm-warning.svg`，发布成功固定引用 `publish-success-check.svg`，消费凭证说明固定引用 `receipt-verify.webp`，不要因为发布评价模块重复生成店铺、食物、头像、搜索空态、状态图标或错误插画。

## Acceptance Checklist

- [x] Matches ShiYou visual language.
- [x] Supports the selected mobile H5 surface.
- [x] Covers required states.
- [x] Includes required `page`, `sections`, and `states` fields.
- [x] Provides enough detail for frontend implementation.
- [x] Specifies how icons, SVGs, images, illustrations, and component-library assets should be handled.
- [x] Covers store search, empty result, pending store creation, similar matching, main form, voucher upload, confirm submit, submitting, success, error and guest login states.
- [x] Requires one and only one review target store.
- [x] Covers text length, at least one rating, optional images, optional voucher, optional tags/category and optional per-capita spend.
- [x] Includes privacy guidance for voucher upload.
- [x] Blocks edit, voucher补传/replacement, collection/following, merchant/admin and private audit content.
- [x] Spec records the retained voucher-sheet image caveat and defines the corrected implementation behavior.
- [x] Reuses the existing guest-login sheet pattern instead of defining a separate publish-review login card.
- [x] Treats the error image as one contextual error state; real UI shows only one error at a time.
- [x] Documents existing public assets that should be reused before adding new publish-review imagery.
- [x] Defines publish-review status SVG assets and keeps the success icon free of green-leaf decoration.
- [x] Uses local repository design references and avoids stale external mockup paths.
- [x] Treats similar-store matching and pending-audit publish results as backend/mock-driven states, not browser-side algorithms.
- [x] Avoids showing a negative “unverified” state when the user does not upload a voucher.
