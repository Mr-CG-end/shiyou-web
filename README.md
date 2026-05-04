# 食友 ShiYou 前台前端

食友 ShiYou 是面向新乡市所有大学周边高校学生的真实美食评价与发现社区，覆盖新乡市高校周边的食堂档口、校门口小店、外卖和夜宵等餐饮场景。本仓库只负责前台 H5/Web 的页面、交互、样式、中文文案、前端状态以及 API 对接契约或 mock。

## 项目边界

本仓库负责：

- 前台 H5/Web 页面和移动端体验。
- 浏览、搜索、筛选、排序入口、发布评价、互动、个人主页、我的点赞、账号设置和账号注销等用户侧流程的前端实现。
- 前端样式、响应式适配、加载态、空状态、错误状态和表单反馈。
- API 请求契约、mock 数据和联调前演示数据。

更完整的边界说明见 [docs/product/frontend-scope.md](docs/product/frontend-scope.md)。

## 技术栈

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- pnpm
- Vitest / Playwright
- Ultracite / Oxfmt / Oxlint / Knip

## 文档入口

- [docs/README.md](docs/README.md)：文档目录结构。
- [docs/product/requirements.md](docs/product/requirements.md)：产品需求和验收边界。
- [docs/product/frontend-scope.md](docs/product/frontend-scope.md)：本仓库前台职责边界。
- [docs/conventions/README.md](docs/conventions/README.md)：项目规范入口。

## 常用命令

```bash
pnpm install
pnpm run dev
pnpm run check:types
pnpm run lint
pnpm run test
pnpm run build-local
pnpm run clean
pnpm run commit
```

`clean` 用于清理本地构建产物，`commit` 用于按 Conventional Commits 交互式生成提交信息。仅做文档修改时通常不需要完整构建；修改代码时按变更范围选择最低成本验证。
