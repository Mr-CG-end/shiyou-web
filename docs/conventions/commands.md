# 命令规范

## 包管理器

- 使用 pnpm。
- 不使用 npm、yarn 或 bun 安装、运行或修改依赖。
- 未经明确要求，不修改 `package.json`、lockfile 或依赖配置。

## 验证脚本

需要验证时只使用以下脚本：

```bash
pnpm run build-local
pnpm run lint
pnpm run check:types
pnpm run check:deps
pnpm run test
```

## 辅助脚本

以下脚本可用于本地开发辅助，但不作为验证结论依据：

```bash
pnpm run build
pnpm run dev
pnpm run start
pnpm run clean
pnpm run commit
```

- `build` 用于 Jenkins 或部署流水线打包：先执行 Next.js standalone 构建，再把可部署产物整理到 `dist/`。不要把 `.next/`、`dist/` 或压缩包提交到 Git。
- `clean` 只用于清理本地构建产物。
- `commit` 只用于交互式生成符合 Conventional Commits 的提交信息；提交校验仍以 `commitlint` 为准。

## 执行原则

- 优先运行与变更范围匹配的最低成本检查。
- 文档变更通常不需要完整构建；代码变更至少运行类型检查或 lint 中相关项。
- 中文文案变更通过人工检查文案入口和页面展示一致性。
- 依赖边界或 import 结构变更运行 `pnpm run check:deps`。
- UI 行为或页面交互变更按风险补充测试或本地验证。

## 禁止事项

- 不运行未列出的 `pnpm run` 脚本。
- 不为绕过检查修改配置。
- 不在未确认目的时执行破坏性 git 命令。
