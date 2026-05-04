# Git 协作规范

本文定义食友 ShiYou 前台前端仓库的 Git 分支、提交和合并规则。目标是让团队改动可追踪、易审核、少冲突。

## 分支命名

开发新功能、修复问题或调整文档时，从最新的 `dev` 分支创建个人开发分支。

格式：

```txt
<分支类型>/<你的名字拼音>
```

示例：

```txt
feat/zhangsan
fix/zhangsan
docs/zhangsan
```

常用分支类型：

- `feat`：新功能。
- `fix`：Bug 修复。
- `docs`：文档调整。
- `style`：格式或样式调整。
- `refactor`：重构。
- `chore`：工具、构建、依赖或杂项维护。

如果同一个人同时处理多个任务，可在姓名后追加简短任务名：

```txt
feat/zhangsan-home-feed
fix/zhangsan-login-code
```

## 提交信息

提交信息必须使用 Conventional Commits。

格式：

```txt
<type>(<模块名>): <描述>
```

示例：

```txt
feat(首页模块): 增加首页展示卡片
fix(登录模块): 修复验证码倒计时状态
docs(协作规范): 补充 Git 分支命名规则
```

常用 `type`：

- `feat`：新增功能。
- `fix`：修复 Bug。
- `docs`：更新文档。
- `style`：代码格式、样式或不影响逻辑的调整。
- `refactor`：代码重构。
- `chore`：构建、工具、依赖或杂项变动。

提交描述要求：

- 使用简短、具体的中文描述。
- 说明改了什么，不写空泛描述。
- 不把多个无关事项塞进同一个提交。

## 合并流程

- `dev` 是日常测试和集成目标分支。
- 严禁直接向 `main` 推送代码。
- 个人分支可以随时提交并推送到远程个人分支，用于备份和进度同步。
- 只有功能模块开发完成，且本地测试无误后，才将改动合并到 `dev`。
- 合并到 `dev` 前，应先同步最新 `dev`，解决冲突并完成必要验证。
- `main` 仅用于稳定版本、发布或项目负责人确认后的合并。

推荐流程：

```bash
git switch dev
git pull origin dev
git switch -c feat/zhangsan
```

开发完成后：

```bash
git fetch origin
git switch dev
git pull origin dev
git switch feat/zhangsan
git merge dev
```

日常开发中，可随时将个人分支提交并推送到远程个人分支作为备份。

```bash
git push origin feat/zhangsan
```

功能模块开发完成、同步最新 `dev`、解决冲突并通过本地验证后，再发起合并到 `dev` 的请求。

## 协作习惯

- 每天开始开发前，先拉取最新 `dev`，减少后续冲突。
- 准备合并到 `dev` 前，再次同步最新 `dev`。
- 每天结束开发后，确保将个人分支的代码提交并推送到远程个人分支，例如 `origin/feat/zhangsan`，以便作为代码备份，也方便团队成员及时看到进展。
- 未完成或未通过本地验证的功能不要合并进 `dev`。
- 提交前检查 `git status`，确认没有提交 `node_modules`、本地环境文件、临时文件、个人 IDE 配置或无关生成物。
- 如果发现 `.gitignore` 漏掉明显本地文件，先补 `.gitignore`，再提交业务改动。

## Agent 要求

- AI 需要提交时，也必须遵守本文的分支和提交信息规则。
- 未经用户明确要求，AI 不创建提交、不推送分支、不合并到 `dev` 或 `main`。
- 如果当前分支不是个人开发分支，AI 只说明风险，不擅自切分支或改写历史。
