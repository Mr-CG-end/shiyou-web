---
title: API 错误码前端契约
status: active
owner: frontend
scope: architecture
updated: 2026-06-08
---

# API 错误码前端契约

本文记录食友 ShiYou 前台 H5/Web 需要消费、映射或测试的后端业务错误码。这里只描述前端可观察行为和 UI 映射边界，不定义后端实现、数据库状态或后台治理流程。

## 使用规则

- 新增后端错误码时，先在本文按模块补充语义和前端处理建议，再更新对应 API adapter、页面状态或测试用例。
- 前端只对用户可观察状态做映射，例如 Toast、表单错误、空状态、不可操作提示、登录引导。
- 后台审核、后台权限、数据库和任务治理错误码不作为本仓库实现范围；如产品或联调需要记录，只标注为前台不消费。
- 如果后端 message 已足够明确，前端可短期透传；稳定后应沉淀为集中中文文案或模块内错误映射，避免散落判断。

## 评价 / 互动 / 搜索模块（3500-3599）

### 评价发布和展示

| 错误码 | 后端枚举 | 含义 | 前端处理建议 |
| --- | --- | --- | --- |
| `3502` | `CodeReviewContentTooLong` | 评价内容字数超限 | 发布评价页提示字数超限，并保留已填写内容 |
| `3503` | `CodeReviewNoScoreItem` | 至少填写一个评分项 | 发布评价页提示至少填写一个评分项 |
| `3504` | `CodeReviewScoreInvalid` | 评分值超出范围或精度不正确 | 提示评分异常；若可定位评分项，优先展示字段级错误 |
| `3505` | `CodeReviewImageCountExceed` | 图片数量超过限制 | 图片选择或提交后提示数量超限，保留已合规图片 |
| `3506` | `CodeReviewTagInvalid` | 标签或菜品类别无效或已停用 | 提示标签或菜品类别不可用，保留表单内容 |
| `3507` | `CodeReviewShopDuplicate` | 7 天内已对该店铺发表过评价 | 展示重复评价提示，不进入发布成功态 |

### 互动管理

| 错误码 | 后端枚举 | 含义 | 前端处理建议 |
| --- | --- | --- | --- |
| `3510` | `CodeCommentContentTooLong` | 评论内容字数超限 | 评论输入区提示字数超限，保留输入内容 |
| `3511` | `CodeCommentLevelExceed` | 评论嵌套层级超限 | 回复入口或提交后提示不可继续回复 |
| `3512` | `CodeReportReasonInvalid` | 举报原因类型无效 | 举报弹窗提示重新选择原因 |
| `3513` | `CodeReportDetailInvalid` | 举报补充说明字数不符合要求 | 举报弹窗提示补充说明字数问题 |
| `3514` | `CodeReviewNotOperable` | 评价当前状态不可操作 | 点赞、评论、举报等操作展示不可操作提示，并保持原 UI 状态 |
| `3515` | `CodeReportDuplicate` | 已举报过该评价 | 举报弹窗或 Toast 提示已举报 |
| `3516` | `CodeReviewNotFound` | 评价不存在 | 评价详情展示不存在、已删除或不可访问状态 |
| `3517` | `CodeReviewNotOwned` | 评价不属于当前用户 | 删除评价等用户私有操作提示无权限 |

### 搜索和信息流

| 错误码 | 后端枚举 | 含义 | 前端处理建议 |
| --- | --- | --- | --- |
| `3530` | `CodeSearchKeywordEmpty` | 搜索关键词为空 | 搜索页阻止空搜索或展示关键词为空提示 |
| `3531` | `CodeLocationRequired` | 缺少位置信息 | 首页 / 信息流提示需要定位，或按产品规则使用上次位置兜底 |

## 不纳入前台消费

以下错误码属于后台审核治理，本仓库不实现后台页面或后台处理流程，本轮前台测试不覆盖：

| 错误码 | 后端枚举 | 含义 |
| --- | --- | --- |
| `3540` | `CodeAuditRejectReasonRequired` | 拒绝原因必填 |
| `3541` | `CodeVoucherAlreadyAudited` | 凭证已审核 |
| `3542` | `CodeReportAlreadyHandled` | 举报已处理 |
| `3543` | `CodeReviewAuditAlreadyHandled` | 二次审核已处理 |
