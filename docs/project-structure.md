# 食友 ShiYou - 目录结构与配置文件详解

本文档记录了 `shiyou-web` 前台前端项目根目录下的所有核心文件与文件夹的详细作用，供开发过程中（尤其是对构建工具和配置有疑问时）随时查阅。

## 1. 核心代码与资产 (Source & Assets)

这是你平时主要编写业务代码和存放静态资源的地方。

*   **`src/`**：**核心源码目录**。Next.js 的路由 (`app/`)、通用页面组件 (`components/`)、业务逻辑、接口调用和样式层均在此实现。
*   **`public/`**：**静态资源目录**。存放图片 (如 `logo.png`)、字体文件、`favicon.ico` 或 `robots.txt` 等。此处的资源可以直接通过根路径 `/` 在浏览器中公开访问。
*   **`.env` / `.env.production`**：**环境变量文件**。存放本地开发或生产环境需要的配置参数。**注意：** 根据 `AGENTS.md` 规范，不允许在业务代码中直接读取 `process.env.XXX`，必须通过封装好的环境校验入口（如基于 `zod` 的 `@t3-oss/env-nextjs`）获取。

---

## 2. 工程化与工具链配置 (Config & Tooling)

这部分是支撑项目高效流转、保持代码质量和规范一致的基础设施。

*   **`package.json`**：**项目配置与脚本入口**。定义了当前项目所依赖的三方包（`dependencies` 与 `devDependencies`），以及 `pnpm run dev`、`build`、`lint` 等执行指令。
*   **`pnpm-lock.yaml`**：**依赖锁定文件**。由 pnpm 自动生成，用于锁定每个依赖项及其子依赖的精确版本，确保任何机器上 `pnpm install` 安装的结果绝对一致。**切勿手动修改**。
*   **`tsconfig.json`**：**TypeScript 核心配置**。定义了 TS 编译规则、别名路径映射 (如 `@/*` 指向 `src/*`) 以及严格的类型校验规则。
*   **`next.config.ts`**：**Next.js 核心配置**。用于配置框架层的行为，例如重定向策略、CDN 图片域名白名单、打包分析插件或底层的 Webpack/Turbopack 设置。
*   **`oxlint.config.ts`**：**Oxlint 配置文件**。本项目采用极其快速的 Rust 版 Lint 工具 Oxlint，而非传统的 ESLint，用于静态语法检查。
*   **`oxfmt.config.ts`**：**Oxfmt 配置文件**。极速代码格式化工具，替代传统 Prettier。
*   **`knip.config.ts`**：**死代码与依赖检测配置**。`knip` 工具会全局扫描你的代码，帮你找出“写了但从来没调用过的函数”、“定义了没被引用的文件”或“安装了但没使用的 npm 依赖”。
*   **`next-env.d.ts`**：Next.js 自动维护的 TS 全局声明文件，使 TS 能够识别 Next.js 的特有类型。**切勿手动修改**。
*   **`tsconfig.tsbuildinfo`**：TS 编译生成的缓存文件，用于加速后续的增量类型检查。
*   **`.next/`**：本地运行 `dev` 或 `build` 后 Next.js 生成的系统缓存和打包产物。自动忽略，不需要提交到 Git。
*   **`node_modules/`**：本地下载的所有依赖包存放点。自动忽略，不需要提交到 Git。

---

## 3. 测试与保障体系 (Testing)

本项目采用了 **Vitest (单元测试) + Playwright (端到端测试)** 的双轨护航体系。

*   **`tests/`**：**E2E (端到端) 测试脚本目录**。这里存放通过 Playwright 编写的模拟用户真实浏览器交互行为的测试代码。
*   **`playwright.config.ts`**：**Playwright 测试框架配置**。指定需要在哪些浏览器环境 (如 Chrome/Firefox/Safari) 执行测试、重试策略以及基础路径。
*   **`vitest.config.ts`**：**Vitest 单元测试配置**。Vitest 是一个基于 Vite 的极速测试框架，这里主要用于业务逻辑纯函数或 React 独立组件的单元测试配置。
*   **`test-results/`**：Playwright 在本地或 CI 运行测试后，生成的错误截图、报错追踪 (traces) 或 HTML 报告存放目录。自动忽略，不需要提交到 Git。
*   **`codecov.yml`**：**Codecov 测试覆盖率平台配置**。规范了自动化覆盖率报告的计算方式及合格阈值。

---

## 4. Git 协作与 CI/CD 自动化

保障团队代码提交规范，防范低级错误入库的拦截器。

*   **`lefthook.yml`**：**极速 Git Hooks 管理工具**（类似于传统的 Husky）。它在你执行 `git commit` 时**自动触发拦截**。当前配置中，它会自动调用 `ultracite fix` 进行格式化，并执行 `knip` 检测未使用的代码依赖。
*   **`commitlint.config.ts`**：**提交信息格式化约定**。强制规定 Git 的 `commit message` 必须符合业界常规格式，比如 `feat: xxx`（新增功能）或 `fix: xxx`（修复 Bug）。
*   **`.github/`**：**GitHub Actions 流水线配置**。包含 `workflows/`，用于在提交代码或提 PR 时，在云端服务器自动运行 Lint、测试检查等自动化脚本。
*   **`.gitignore`**：指定 Git 应忽略追踪的本地文件或敏感配置路径。
*   **`.coderabbit.yaml`**：**AI 代码审查 (CodeRabbit) 配置**。项目接入的 AI Review 机器人的规则配置文件，用于在 PR 阶段给出代码改进建议。

---

## 5. 项目文档与 AI 规范 (Docs & AI Agents)

指导项目开发纪律的大脑中枢。

*   **`docs/`**：**项目知识文档库**。里面详细分层存储了产品需求 (`product/`)、项目规范与开发约定 (`conventions/`) 以及架构参考 (`architecture/`)。遇到业务逻辑边界不清时，请第一时间翻阅。
*   **`AGENTS.md`**：**AI 最高指导原则（重要）**。定义了包括我在内的所有 AI Agent 在此工作区必须遵循的红线与纪律。是保护项目架构不被 AI “过度热心”破坏的护城河。
*   **`CLAUDE.md`**：类似上述的 AI 补充性提示词指令说明。
*   **`.agents/`**：系统或专用 AI Agent 存放执行 “Skills (技能)” 脚本的隐藏目录，常用于任务分析或复杂逻辑编排阶段。
*   **`README.md`**：项目对外的主页与门面，记录基础简介。
*   **`LICENSE`**：开源授权与版权声明。

---
> **📌 如何使用此文档？**
> 当你在终端遇到未知的检查报错（如 `knip` 报依赖错误，或 `oxlint` 拦截了你），或者不确定新写的测试脚本该放在哪里时，即可查阅本文档迅速定位对应配置文件的位置和原理。
