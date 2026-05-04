# 测试规范

## 测试范围

- 测试覆盖应匹配风险和改动范围。
- 小型纯展示变更可用静态检查或截图验证。
- 共享工具、跨页面逻辑、表单校验、数据转换和关键用户路径需要测试。
- 避免为了覆盖率添加没有行为价值的测试。

## 文件命名

- 单元测试使用 `*.test.ts`，与实现文件同目录。
- 集成测试使用 `*.spec.ts`，放在 `tests/` 目录。
- Playwright 端到端测试使用 `*.e2e.ts`，放在 `tests/` 目录。

## 测试描述

- 顶层 `describe` 写被测对象。
- 嵌套 `describe` 用于分组场景或上下文。
- `it` 标题简短，使用第三人称现在时，表达 `verb + object + context`。
- 不使用 `should`、`works`、`handles`、`checks`、`validates`。
- 标题不加句号。

## Mock

- 避免不必要 mock。
- 只有外部边界、时间、网络、浏览器 API 或难以稳定控制的依赖才 mock。
- mock 后仍要验证用户可观察行为，而不是实现细节。

## 验证策略

- 类型问题运行 `pnpm check:types`。
- lint 和代码风格问题运行 `pnpm lint`。
- 依赖边界问题运行 `pnpm check:deps`。
- 中文文案完整性问题检查文案入口、页面展示和相关测试。
- 行为变更运行 `pnpm test` 或 `pnpm test:e2e`。
