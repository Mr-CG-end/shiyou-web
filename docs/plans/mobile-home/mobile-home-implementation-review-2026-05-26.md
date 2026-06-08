---
title: 首页模块已完成阶段实现审查 (2026-05-26)
status: completed
owner: frontend
scope: plans
updated: 2026-05-26
---

# 首页模块已完成阶段实现审查 (2026-05-26)

本文审查 `docs/plans/mobile-home-phase-plan.md` 中标记为已完成的 Phase 0-5 是否与当前首页实现一致。审查重点是前台首页 `/` 的模块边界、数据契约、定位刷新、分页状态、文案与测试可验证性；Phase 6 移动 H5 视口验收和 Phase 7 测试环境联调不作为本次完成判断。

> **执行状态（2026-05-26）**：P1-1 与 P2-1 已修复。`HomeDataContext.tsx` 已接入 `requestLocation()` 统一定位 helper，阶段计划中的分页 `data-testid` 也已同步为代码实际值。Phase 6 移动 H5 视口验收仍是后续待办，不在本次修复范围内。

## 审查范围

- **阶段计划**：[docs/plans/mobile-home-phase-plan.md](./mobile-home-phase-plan.md)
- **UI spec**：[docs/design/mobile-home/ui-spec.md](../design/mobile-home/ui-spec.md)
- **页面入口**：[src/app/(main)/page.tsx](../../src/app/(main)/page.tsx)
- **首页客户端实现**：[src/app/(main)/_home/](../../src/app/(main)/_home/)
- **首页类型与数据层**：[src/types/home.ts](../../src/types/home.ts)、[src/libs/api/home.ts](../../src/libs/api/home.ts)、[src/app/api/home/snapshot/route.ts](../../src/app/api/home/snapshot/route.ts)

## 总览结论

Phase 0-3 的模块边界和数据契约整体成立：首页不再引入学校选择 / 学校定位，不主动传 `schoolId` / `school_id`；页面数据通过 `getHomeSnapshot()` adapter 请求 `POST /api/home/snapshot` mock route，字段集中在首页类型契约内。

Phase 4-5 原先存在一个需要优先修正的实现偏差：仓库已经实现了 `requestLocation()` 统一定位 helper，并在测试中覆盖浏览器与微信路径，但页面运行流实际仍调用 `HomeDataContext.tsx` 内部的 `requestRealtimeLocation()`，只走 `navigator.geolocation`。该偏差已在 2026-05-26 修复：页面运行流现在直接调用 `requestLocation()`。

Phase 6 仍按计划处于待完成状态。本次未做移动浏览器截图、console 检查或真实下拉刷新视觉验收，因此不能把首页移动 H5 体验标记为已验收。

---

## Findings

### P1-1 页面层未接入统一定位 helper，微信定位路径不会在首页运行（已修复）

| 项 | 内容 |
| --- | --- |
| 原位置 | [HomeDataContext.tsx](../../src/app/(main)/_home/HomeDataContext.tsx) 内部定义并调用 `requestRealtimeLocation()`；[home-location.ts](../../src/app/(main)/_home/home-location.ts) 导出 `requestLocation()` |
| 计划描述 | Phase 4/5 执行记录写明 `home-location.ts` 实现 `requestLocation()`：微信优先 + 浏览器兜底、10 秒超时、坐标范围校验，并作为统一定位 helper |
| 原代码现状 | 首页数据流在 `runSnapshot()` 中调用 `requestRealtimeLocation()`，没有调用 `requestLocation()`；该内部函数只检查 `navigator.geolocation`，也没有使用 `getWxJsSdkSignature()` |
| 影响 | 在微信 H5 环境中，即使后续签名接口接好，首页页面层仍不会走 `wx.getLocation`；`home-location.ts` 的微信路径测试通过不能证明首页真实运行流支持微信定位 |
| 修复 | `HomeDataContext.tsx` 已改为直接 `import { requestLocation } from './home-location'` 并在 `runSnapshot()` 中调用；内部重复的 `requestRealtimeLocation()`、`GEOLOCATION_OPTIONS` 和 `getHomeLocationFailureStatus` 依赖已删除 |
| 验证 | 新增首页定位接线回归测试；`pnpm run test -- "src/app/(main)/_home/home-location.test.ts"` 已通过 |

### P2-1 阶段计划中的 `data-testid` 名称与代码实际值不一致（已修复）

| 项 | 内容 |
| --- | --- |
| 位置 | [HomeFeedSection.tsx](../../src/app/(main)/_home/HomeFeedSection.tsx)；[mobile-home-phase-plan.md](./mobile-home-phase-plan.md) |
| 原计划描述 | 当前完成度与执行记录中写明暴露 `pagination-loading-more / pagination-end-of-list` |
| 代码现状 | 实际属性是 `home-feed-pagination-loading-more` 与 `home-feed-pagination-end-of-list` |
| 影响 | Phase 6 或后续 E2E 如果按计划文档写选择器，会找不到节点；这是测试可验证性偏差，不影响用户界面 |
| 修复 | `mobile-home-phase-plan.md` 已同步为代码实际值，后续 Phase 6 / E2E 以 `home-feed-pagination-loading-more` 与 `home-feed-pagination-end-of-list` 为准 |

### OK-1 首页学校选择 / 学校定位边界符合阶段目标

| 项 | 内容 |
| --- | --- |
| 依据 | `rg` 检查首页实现、首页 adapter、mock route 与首页类型时，学校相关命中主要来自计划文档本身；代码路径未发现主动发送 `schoolId / school_id` 的实现 |
| 代码现状 | `getHomeSnapshot()` 构造请求体只包含合法坐标、`dish_category`、`page`、`page_size`；mock route 只消费同一组字段 |
| 判断 | Phase 0 / Phase 3 关于“去掉学校选择和学校定位，但保留用户自身定位”的边界基本成立 |

### OK-2 首页数据边界和 mock API 基本符合 Phase 3

| 项 | 内容 |
| --- | --- |
| 位置 | [src/libs/api/home.ts](../../src/libs/api/home.ts)、[src/app/api/home/snapshot/route.ts](../../src/app/api/home/snapshot/route.ts)、[src/types/home.ts](../../src/types/home.ts) |
| 代码现状 | adapter 统一请求 `/api/home/snapshot`，负责请求体清洗、蛇形到 camelCase 映射和错误归一；mock route 返回 `location_status`、榜单、信息流和分页 envelope |
| 判断 | 页面组件没有直接拼接后端响应细节，Phase 3 的 adapter / mock route 分层成立 |

### REVIEW-GAP-1 Phase 6 移动 H5 验收仍缺记录

| 项 | 内容 |
| --- | --- |
| 计划状态 | Phase 6 在阶段计划中仍标记待完成 |
| 缺口 | 尚未看到 360px、390px、430px 视口截图或文字验收记录；未验证底部导航遮挡、长文本、三图信息流、下拉刷新、定位失败兜底和 console 错误 |
| 判断 | 不能把首页移动 H5 体验视为已验收；本审查只确认代码静态状态 |

## 阶段对照

| 阶段 | 计划目标 | 代码证据 | 审查状态 |
| --- | --- | --- | --- |
| Phase 0：规格与模块边界 | 首页作为完整模块；不提供学校切换 / 学校定位；保留用户自身定位 | UI spec 与计划均明确该边界；首页数据层没有学校归属字段 | 通过 |
| Phase 1：首页静态结构与视觉骨架 | `/` 委托到 `HomePageClient`，首页私有组件集中在 `_home` | `page.tsx` 渲染 `HomePageClient`；头图、搜索、榜单、引导、分类、信息流均在 `_home` | 通过 |
| Phase 2：首页入口与交互闭环 | 搜索、榜单、发布、评价卡和底部导航有明确入口 | 本次未逐个浏览器点击验证；静态组件结构具备入口承接 | 部分通过，待 Phase 6 实测 |
| Phase 3：数据边界与 Next mock API | adapter + mock route；请求体不含 `schoolId` | `getHomeSnapshot()` 与 `POST /api/home/snapshot` 符合字段边界 | 通过 |
| Phase 4：下拉重新定位、刷新、筛选与分页 | 首屏 / 下拉刷新重新定位；触底加载不重定位；分类重置分页 | reducer 与 `HomeDataContext` 数据流已覆盖；页面层已接入 `requestLocation()` 统一定位 helper | 通过 |
| Phase 5：状态、文案与可维护性收尾 | 文案集中、学校残留清理、测试覆盖定位 helper / adapter / mock route / reducer | 测试与集中 copy 已存在；计划记录的 testid 已同步为代码实际值，并新增页面定位接线回归测试 | 通过 |

## 原推荐处理顺序（已执行）

1. **先修 P1-1**：让 `HomeDataContext.tsx` 直接调用 `requestLocation()`，删除重复浏览器定位桥接，确保微信路径签名落地后无需再改页面层。
2. **再修 P2-1**：同步 `data-testid` 文档或代码，建议以当前代码值 `home-feed-pagination-loading-more`、`home-feed-pagination-end-of-list` 为准。
3. **补 Phase 6 验收**：在 360px / 390px / 430px 视口记录首页首屏、底部导航、下拉刷新、触底加载、定位拒绝兜底和 console 状态。

## 执行记录（2026-05-26）

已落地：

- `HomeDataContext.tsx` 已统一调用 `requestLocation()`，页面层不再维护重复的 `navigator.geolocation` bridge。
- `home-location.test.ts` 增加首页定位接线回归测试，防止页面运行流绕过统一定位 helper。
- `mobile-home-phase-plan.md` 已把分页状态 `data-testid` 同步为 `home-feed-pagination-loading-more` / `home-feed-pagination-end-of-list`。

仍未处理：

- Phase 6 移动 H5 视口验收仍待执行，需后续补 360px / 390px / 430px 截图或文字验收记录。

## 验证记录

本次已做静态核对：

- 读取并对照 [docs/plans/mobile-home-phase-plan.md](./mobile-home-phase-plan.md) 与 [docs/design/mobile-home/ui-spec.md](../design/mobile-home/ui-spec.md)。
- 读取首页核心实现：[HomeDataContext.tsx](../../src/app/(main)/_home/HomeDataContext.tsx)、[HomePageClient.tsx](../../src/app/(main)/_home/HomePageClient.tsx)、[HomeFeedSection.tsx](../../src/app/(main)/_home/HomeFeedSection.tsx)、[home-location.ts](../../src/app/(main)/_home/home-location.ts)。
- 读取首页数据层：[src/libs/api/home.ts](../../src/libs/api/home.ts)、[src/app/api/home/snapshot/route.ts](../../src/app/api/home/snapshot/route.ts)。
- 执行 `rg -n "requestRealtimeLocation|requestLocation\\(|home-feed-pagination|schoolId|school_id|学校定位|学校选择" ...`，确认定位调用偏差、testid 实际值和学校字段边界。

本次修复后验证：

- `pnpm run test -- "src/app/(main)/_home/home-location.test.ts"`：通过，37 个测试通过。
- `pnpm run lint`：通过。
- `pnpm run check:types`：通过。
- 未做浏览器 / Playwright 移动视口截图验收；这仍属于 Phase 6 待办。
