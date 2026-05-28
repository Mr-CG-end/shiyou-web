---
title: 首页模块阶段计划
status: integration_pending
owner: frontend
scope: plans
updated: 2026-05-27
---

# 首页模块阶段计划

本文记录前台首页模块的当前完成度、需求边界、阶段任务和验收方式。首页入口是 `/`，实现位于 `src/app/(main)/page.tsx` 和 `src/app/(main)/_home/`。首页需要去掉学校选择和学校定位，但保留用户自身定位：首次进入首页获取当前位置，下拉刷新时重新定位并刷新首页数据。

## 当前完成度

已完成的前端基础：

- `/` 已委托到 `HomePageClient`，首页私有组件集中在 `src/app/(main)/_home/`。
- 首页已有品牌头图、搜索入口、双榜单卡片、引导横幅、分类 chips、评价卡片信息流和底部主导航。
- 首页评价卡、榜单更多、搜索和发布入口已能跳转到对应前台路径。
- 首页所有用户可见中文文案统一通过 `appCopy.homePage` 暴露，并按 antd-mobile `PullStatus` 对齐 `pullToRefresh.{pulling, canRelease, refreshing, complete}` 四阶段文案。
- 首页 adapter 已通过 `src/libs/api/home.ts` 统一请求 `GET /api/v1/reviews/` 真实信息流接口，封装 query 清洗、真实评价列表到首页信息流的字段映射与四类错误归一。
- 首页小榜单不新增接口，继续由前端基于首页信息流数据轻量派生展示；本地 `POST /api/home/snapshot` mock route 仅保留为历史本地兜底，不再是首页默认数据入口。
- 首页双榜单卡片已补齐卡片内加载态、异常态、空态；异常态不再显示小号重试按钮，统一使用信息流整体重试入口。
- 推荐评价卡已调整为「店铺图 + 店名/评分 + 元信息 + 标签 + 正文 + 作者互动」结构，已移除收藏入口和“大一 / 大二 / 大三 / 大四”等学生标签。
- 首页下拉刷新已补充 antd-mobile `PullToRefresh` 手势目标的 `touch-action` 样式，避免内嵌浏览器优先抢占拖拽手势。
- 首页引导横幅已完成落点：分享真实评价进入 `/publish`；食友指南进入 `/guides/feast`，该页面已由占位页替换为轻量指南页。
- 首页类型契约集中在 `src/types/home.ts`，禁止 `schoolId` / `school_id` 等学校归属字段；`ReviewFeedItem.categoryKey` 通过 `Exclude<...>` 排除聚合分类。
- 推荐评价信息流固定每页 20 条；首屏 / 下拉刷新替换第一页，触底加载追加下一页，切换分类重置分页且不重定位。
- 用户自身定位由 `src/app/(main)/_home/home-location.ts` 统一封装，浏览器走 `navigator.geolocation`，微信 H5 通过 `wx.getLocation`，向页面层只暴露 `{ status, coordinates }`；`getWxJsSdkSignature` 以 stub 形式预留签名接口契约。
- 首页客户端状态机抽出为纯函数 reducer（`homePageReducer.ts`），通过单飞 `inFlightToken` 控制并发；`loading / empty / error` 互斥，`endOfList` 后忽略加载更多，加载更多失败回滚 `pagination.page`。
- `data-testid` 暴露 `home-feed-loading / empty / error / retry / home-feed-pagination-loading-more / home-feed-pagination-end-of-list` 与 `home-location-status`，便于 Phase 6 视口验收与回归测试。
- 单元与属性测试覆盖 adapter、mock route、定位 helper 与 reducer 共 25 条 Correctness Properties（fast-check ≥100 iterations），全部通过。
- 已通过 `pnpm run check:types` 与首页相关 targeted tests；`pnpm run lint` 当前剩余失败为仓库既有 `.mcp.json` 格式问题，与首页模块无关。

## 待完成项

需要后续补齐的工作：

- 移动 H5 / 微信 WebView 真机验收记录：360px、390px、430px 视口截图或文字结论、下拉刷新、定位授权 / 拒绝兜底和 console 检查（属于 Phase 6）。
- 微信 H5 阶段需要后端或测试环境提供 JS-SDK 签名接口；当前 `getWxJsSdkSignature` 返回 `null`，签名落地后由 helper 内部替换实现，页面层无需变更（属于 Phase 7）。
- 测试环境需要继续确认 `/api/v1/reviews/` 的字段稳定性：`shop.distance`、`tags`、图片、头像、分类筛选字段、分页字段和错误 envelope；当前首页已接入综合信息流，缺失字段使用前端兜底资源或空值保护。
- 当前首页前端功能基本完成，剩余重点是后端接口联调、微信 JS-SDK 签名接入和真机验收。

明确不属于首页模块的能力：

- 首页学校选择、学校定位或 `schoolId` / `school_id` 请求参数。
- 搜索页、榜单页、发布页、评价详情页的完整实现；首页只负责这些路径的入口跳转。
- 后端真实推荐算法、热度分、距离计算、学校归属维护、地图服务配置和测试环境真实接口实现。
- 微信 JS-SDK 签名生成、公众号接口权限配置、生产域名权限配置。
- 后台管理端、数据库、审核、排行计算任务和运营配置。

## 设计风格约束

首页后续修改必须延续现有首页设计风格，不重新定义视觉语言。

- 视觉依据优先级：`docs/design/mobile-home/ui-spec.md` 和参考图优先，其次是 `DESIGN.md` 与 `src/styles/global.css` 中的 ShiYou token。
- 保持食友移动端已有的暖色校园美食社区气质：米白背景、柔和粉色主色、浅阴影白卡片、圆角搜索框、轻插画氛围、真实食物 / 店铺图片和可信评价语气。
- 保持当前首页结构节奏：品牌头图、搜索入口、双榜单预览、引导横幅、分类 chips、评价信息流和固定底部主导航，不改成营销落地页、重运营弹窗页或桌面化布局。
- 样式实现优先使用 `bg-sy-*`、`text-sy-*`、`border-sy-*`、`rounded-sy-*`、`shadow-sy-*` 等项目 token；不要临时引入随机 hex 色、重阴影、玻璃拟态、深色科技风或大面积复杂渐变。
- `antd-mobile` 只承接 PullToRefresh、Toast 等移动端交互能力；页面级卡片、榜单、评价信息流和视觉骨架继续按现有自定义组件风格实现。

## 阶段计划

### Phase 0：规格与模块边界对齐（已完成）

目标：把首页作为完整前台模块规划，并明确首页不提供学校切换或学校定位。

- 核对 `docs/design/mobile-home/ui-spec.md`，确认首页包含品牌头图、搜索、榜单、引导、分类、信息流和底部导航。
- 明确首页只负责入口承接，不实现搜索、榜单、发布、评价详情等落点页面的完整业务。
- 明确首页不提供学校切换块，不主动传 `schoolId` / `school_id`。
- 明确首页保留用户自身定位，并通过下拉刷新触发重新定位和首页数据刷新。
- 在计划中区分前端可实现能力与后端 / 配置能力。

验收：

- UI spec 覆盖首页完整结构、状态和交互。
- 本计划的「明确不属于首页模块的能力」不再把用户自身定位误写成要移除的能力。
- 本计划明确排除学校选择 / 学校定位，并保留用户自身定位和下拉刷新重新定位。

### Phase 1：首页静态结构与视觉骨架（已完成）

目标：让首页具备可浏览的移动 H5 主界面。

- 建立 `src/app/(main)/page.tsx` 到 `HomePageClient` 的页面入口。
- 拆分首页私有组件到 `src/app/(main)/_home/`，避免污染共享组件目录。
- 实现品牌头图、搜索入口、榜单预览、引导横幅、分类筛选和推荐评价卡。
- 按 `docs/design/mobile-home/ui-spec.md` 对齐移动端单列布局、图片比例、底部留白和安全区。
- 后续视觉调整必须参照已有首页风格和 ShiYou token，不引入新的页面视觉体系。

验收：

- `/` 首屏可见首页核心模块，而不是占位页。
- 360px-430px 宽度下无横向滚动、关键按钮遮挡或明显文本溢出。
- 首页私有组件仍位于 `src/app/(main)/_home/`。

### Phase 2：首页入口与交互闭环（已完成）

目标：首页上的核心入口都能进入对应前台路径。

- 搜索框进入搜索页。
- 双榜单卡片的「更多」进入榜单页对应视图。
- 引导横幅中的发布入口进入发布评价流程。
- 推荐评价卡进入 `/review/<id>`。
- 底部主导航承接首页、榜单、发布、通知、我的。
- 点赞、评论、收藏等需要登录的交互使用首页内的登录引导保护，不在首页内实现完整业务闭环。

验收：

- 首页核心点击目标都有明确 `href` 或前端跳转处理。
- 未登录触发受限交互时，不会静默失败。
- 首页不直接实现落点页面的业务细节。

### Phase 3：首页数据边界与真实信息流接口（已完成）

目标：页面组件不直接读取散落 mock 数据，首页信息流通过明确 adapter 获取；真实接口只负责综合信息流，小榜单不新增后端接口。

- 定义 `src/types/home.ts` 首页快照、榜单、信息流、定位状态和分页类型。
- 使用 `src/libs/api/home.ts` 作为首页数据 adapter。
- 使用 `GET /api/v1/reviews/` 作为首页真实信息流接口。
- query 只发送 `page`、`size`，以及合法用户自身定位 `lat` / `lng`；当前不发送 `category` / `tag_ids`。
- 请求不得包含 `schoolId` / `school_id`。
- adapter 将真实评价列表映射为首页现有 `HomeSnapshotResponse`，小榜单继续由前端兜底数据承接。

验收：

- adapter query 包含用户自身定位字段时只传 `lat` / `lng`。
- adapter 不要求 `schoolId` / `school_id` 即可返回首页快照。
- 首页组件消费 adapter 返回的数据，而不是直接拼接接口响应细节。

### Phase 4：下拉重新定位、刷新、筛选与分页（已完成）

目标：首页内容加载语义完整，定位、刷新、筛选和加载更多互不混淆。

- 首次进入首页时，请求用户自身定位，再请求第一页首页快照。
- 下拉刷新时，重新请求用户自身定位，再替换第一页榜单和帖子。
- 触底加载更多时，只请求下一页帖子并追加列表，不重新定位。
- 切换分类时，保留当前定位，只重置分页并请求第一页。
- 数据失败时展示错误状态，保留搜索、榜单、发布和底部导航入口可用。
- 无内容时展示空状态和发布入口。
- 定位失败、拒绝或超时时，展示对应提示，并使用上次位置或默认位置继续请求首页快照。

定位接入说明：

- 本地开发和普通浏览器阶段先使用 `navigator.geolocation`。
- 微信 H5 阶段采用微信 JS-SDK `wx.getLocation` 作为优先定位源；接入前需要后端或测试环境提供 JS-SDK 签名接口。
- 前端封装统一定位 helper，向页面层返回同一份 `{ status, coordinates }` 结果。
- 微信 JS-SDK 不可用、签名失败、用户拒绝授权、定位超时或浏览器不支持定位时，统一降级到上次位置或默认位置。
- 首页只把用户自身定位用于首页推荐和距离排序，不引入学校选择或学校定位状态。

微信 JS-SDK 签名接口获取方式：

- 前端不能直接生成微信签名；签名需要后端持有公众号 `appSecret`，用 `access_token` 换取 `jsapi_ticket` 后按微信规则生成。
- 建议后端提供同源接口，例如 `GET /api/v1/wechat/js-sdk-signature?url=<encodedCurrentUrl>`；前端也可以通过现有 `/api/backend/...` 代理访问测试环境接口。
- 前端传给后端的 `url` 必须是当前页面完整 URL 去掉 hash 的结果，即 `window.location.href.split('#')[0]`；签名必须和这个 URL 完全一致，否则 `wx.config` 会失败。
- 建议响应字段与当前前端 stub 对齐：`appId`、`timestamp`、`nonceStr`、`signature`。
- 后端可缓存 `jsapi_ticket`，但不要缓存单个页面 URL 的签名过久；接口失败时前端会按定位失败处理，不在微信环境回退浏览器定位，避免出现两次定位弹窗。

验收：

- 首次进入首页会进入定位和首页快照请求流程。
- 下拉刷新后列表替换，不重复追加旧第一页。
- 触底加载更多后列表追加。
- 切换分类后分页重置到第一页。
- 定位失败时仍能展示默认或上次位置数据。
- loading、empty、error、定位中、刷新中、分页耗尽状态可被测试或手动验证。

### Phase 5：状态、文案与可维护性收尾（已完成）

目标：首页模块达到后续联调和回归可维护的状态。

- 检查首页所有用户可见中文是否走 `appCopy.homePage` 或已有集中入口。
- 清理首页中与学校选择、学校定位相关的文案、状态、测试和无效导入。
- 保留用户自身定位相关的类型、状态、文案和测试。
- 检查首页图片、头像、店铺图和评价图资源路径是否稳定。
- 检查首页组件中是否存在本次改动引入的未使用变量、无效导入或重复逻辑。
- 补充或保留有价值的单元测试，覆盖首页数据 adapter、mock route、定位 helper、刷新和分页逻辑。

验收：

- `rg "schoolId|school_id|学校定位|学校选择" docs/plans/mobile-home-phase-plan.md`
- `pnpm run test -- src/libs/api/home.test.ts src/app/api/home/snapshot/route.test.ts src/app/(main)/_home/home-location.test.ts`
- `pnpm run check:types`
- `pnpm run lint`
- `pnpm run check:deps`

### Phase 6：移动 H5 验收（待完成）

目标：确认首页在真实移动端约束下可用。

- 检查 360px、390px、430px 视口。
- 检查底部导航不遮挡最后一张评价卡。
- 检查搜索、榜单、发布、评价详情入口可达。
- 检查长店铺名、长评价正文、三图信息流、空状态和错误状态。
- 检查下拉刷新能触发重新定位流程，并替换第一页首页数据。
- 检查拒绝定位时仍能展示默认或上次位置数据。
- 检查浏览器 console 是否有关键运行时错误。

验收：

- 保留截图或文字验收记录。
- 关键路径无横向滚动、遮挡、不可读文本或运行时错误。
- 首页观感仍符合 `docs/design/mobile-home/ui-spec.md` 的暖色校园美食社区风格，没有偏离为营销页、后台页或深色科技风。
- 本地 `/` 返回 200。

### Phase 7：测试环境首页接口联调（后端契约稳定后）

目标：把本地 Next mock API 切换到测试环境真实首页接口，同时保持首页体验不回退。

- 与后端确认首页快照接口路径、请求字段、响应 envelope、错误码和分页字段。
- 确认真实接口继续接收用户自身定位字段 `lat` / `lng`，且不要求 `schoolId` / `school_id`。
- 确认分类筛选字段与首页分类 chips 的映射关系；当前首页只启用综合信息流，暂不发送 `category` / `tag_ids`。
- 确认测试环境是否提供微信 JS-SDK 签名接口，以及签名接口路径、请求字段、缓存策略和错误返回。
- 更新 `src/libs/api/home.ts` 字段映射，必要时替换或旁路 `src/app/api/home/snapshot/route.ts`。
- 联调真实 loading、empty、error、定位失败、分页耗尽和接口失败重试。

验收：

- `pnpm run lint`
- `pnpm run check:types`
- `pnpm run test`
- 测试环境完成首页首屏加载、下拉重新定位刷新、分类切换、触底加载、定位失败兜底和接口失败兜底验证。

执行记录（2026-05-25）：

- 删除问题复盘段落，改为当前完成度、待完成项和阶段验收。
- 明确学校选择 / 学校定位 / `schoolId` 不属于首页模块。
- 明确用户自身定位属于首页模块，并通过下拉刷新重新定位后刷新首页数据。
- 补充设计风格约束：后续首页视觉修改必须参照现有首页 UI spec、参考图和 ShiYou token。
- 将本地 Next mock API、微信 H5 定位方案和测试环境接口联调写入后续阶段。

执行记录（2026-05-26，spec：`mobile-home-data-location-refresh`）：

- Phase 3 完成：
  - 在 `src/types/home.ts` 集中并冻结 `Home_Types_Module`；`HomeSnapshotQuery` 仅 5 个可选字段、`HomePagination` 仅 4 个必选字段、`HomeSnapshotResponse` 仅 5 个必选字段，禁止 `schoolId / school_id` 等学校归属字段。
  - `src/libs/api/home.ts` adapter 落地：入参清洗（latitude/longitude 有限性、dishCategory 非空合法字符串、page/pageSize 边界与默认值）、请求体键集合冻结为 `{ latitude?, longitude?, dish_category?, page, page_size }`、`mapBackendHomeSnapshot` 完成蛇形 ↔ camelCase 映射、四类错误归一返回值，复用 `postBackendJson` 不新建 HTTP 客户端。
  - `src/app/api/home/snapshot/route.ts` mock route 落地：仅导出 POST、坐标越界 / 非法分类 / `page_size > 20` 截断、`location_status` 与坐标存在性等价；`overall` / 缺省分类返回综合信息流，具体分类返回对应分类信息流。
- Phase 4 完成：
  - `src/app/(main)/_home/home-location.ts` 实现 `requestLocation()`：微信优先 + 浏览器兜底、10 秒超时、坐标范围校验、`denied/failed/located` 映射；`getWxJsSdkSignature` stub 当前返回 `null`。
  - `src/app/(main)/_home/homePageReducer.ts` 抽出纯函数 reducer，提供 `mergeHomeFeedPage`、`buildHomeSnapshotQuery`、`HomePageState/Action` 与 `inFlightToken` 单飞机制。
  - `HomeDataContext.tsx` 重构为 `useReducer` 驱动；`useHomeData()` 仅暴露只读切片，不暴露 `dispatch`。
  - `HomePageClient.tsx` 接线四条数据流：首屏（mount → 定位 → 第一页）、下拉刷新（重定位 + 替换 + 错误保留旧数据）、触底加载（IntersectionObserver `rootMargin: '200px 0px'`、不重定位、单飞、回滚 `pagination.page`）、切换分类（重置分页、保留榜单）。
  - 暴露稳定 `data-testid`：`home-feed-loading / empty / error / retry / home-feed-pagination-loading-more / home-feed-pagination-end-of-list / home-location-status`，并通过 `aria-live` 同步定位状态文案。
- Phase 5 完成：
  - 文案集中化：`appCopy.homePage` 覆盖 `location.{locating, denied, refreshDenied, failed, refreshFailed}`、`pullToRefresh.{pulling, canRelease, refreshing, complete}`、`feed.{emptyState, emptyFilteredState, errorState, retry, pagination.{loadingMore, endOfList}}` 与 `distance / pricePerPerson / likes` 等函数模板。
  - 学校残留清理：删除孤儿文件 `src/content/mock/xinxiang-universities.ts`；在受影响目录（`src/app/(main)/_home/`、`src/libs/api/home.ts`、`src/app/api/home/snapshot/route.ts`、`src/types/home.ts`、`src/content/copy.ts` 的 `homePage` 子树、`src/content/mock/mobile-home.ts`）执行 `schoolId|school_id|学校定位|学校选择` 不区分大小写搜索零匹配。
  - 单元与属性测试覆盖矩阵落地：
    - `src/libs/api/home.test.ts`：错误归一四类返回值 + Property 2/3/4/5/13。
    - `src/app/api/home/snapshot/route.test.ts`：综合默认值、旧聚合分类回退与 Property 1/6/7/8/9/10/11。
    - `src/app/(main)/_home/home-location.test.ts`：浏览器与微信路径 + Property 14/15 + reducer Property 16/17/18/19/20/21/22/23/24/25。
  - 引入 `fast-check@^4.8.0` 作为 devDependency，每条属性 `numRuns: 100`，浏览器与微信定位通过 `vi.stubGlobal` mock，不依赖真实网络与真实 JS-SDK。
- 质量门：`pnpm run check:types` 通过；`pnpm run test` 22 文件 / 185 测试通过；`pnpm run lint` 与 `pnpm run check:deps` 残留项均属仓库 baseline 预存（auth 模块 jsdoc / `prefer-await-to-then` / `react-hooks/exhaustive-deps`，与首页模块无关）。

## 当前优先级

当前优先推进 Phase 6 / Phase 7：在 360px / 390px / 430px 真实视口下记录截图或文字结论，覆盖下拉刷新、触底加载、定位失败兜底、空态 / 错误态、长店铺名 / 长评价正文以及底部导航不遮挡最后一张评价卡；同时等待测试环境首页接口与微信 JS-SDK 签名接口稳定后进入联调。

执行记录（2026-05-27，首页真实接口与联调收口）：

- 首页默认数据入口已切到 `GET /api/v1/reviews/`，当前只发送 `page`、`size` 和合法 `lat` / `lng`，不发送 `category`、`tag_ids`、`schoolId` 或 `school_id`。
- 首页小榜单不新增接口，基于首页信息流本地派生；榜单卡片已补齐加载态、异常态和空态。
- 首页评价卡已移除收藏入口和学生年级标签，并调整图文层级以提升移动端可读性。
- 首页下拉刷新触摸策略已修复；左侧食友指南页面 `/guides/feast` 已从占位页替换为轻量指南页。
- 本地 dev server 日志 `.codex-dev-server.out.log` / `.codex-dev-server.err.log` 已在停服后删除。

执行记录（2026-05-26，审查修复）：

- 根据 [首页模块已完成阶段实现审查](./mobile-home-implementation-review-2026-05-26.md) 修复 Phase 4 / Phase 5 的接线偏差：`HomeDataContext.tsx` 已改为直接调用 `requestLocation()` 统一定位 helper，删除页面层重复的浏览器定位桥接。
- 补充首页定位接线回归测试，确保页面运行流继续使用 `requestLocation()`，避免微信 JS-SDK 签名接口落地后页面层绕过统一 helper。
- 同步 Phase 6 可验证节点名称：分页加载与耗尽状态以代码实际值 `home-feed-pagination-loading-more` / `home-feed-pagination-end-of-list` 为准。
