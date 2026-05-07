# 前台前端项目规范

本目录记录食友 ShiYou 前台前端的协作约定。规范只覆盖用户侧 Web 前台，不覆盖后台管理、后端服务、数据库设计、RBAC 权限体系或运维部署。

## 技术边界

- 框架：Next.js 16、React 19、TypeScript。
- 样式：Tailwind CSS 4。
- 包管理：pnpm。
- 文案：中文单语言集中管理，不采用 next-intl 多语言。
- 认证：前台只对接自研手机号验证码登录 / 注册与密码登录，不采用 Clerk。
- 数据库与服务端：不采用 Drizzle/ORM/migrations，不在本仓库实现数据库或服务端业务。
- 安全与监控：不采用 Arcjet 或 Sentry。
- 目标：交付清晰、可维护、可验证的前台用户体验。

## 文档索引

- [coding.md](./coding.md)：TypeScript、React、模块组织和代码风格。
- [frontend.md](./frontend.md)：前台页面、组件、交互和样式规范。
- [copywriting.md](./copywriting.md)：中文单语言文案管理规范。
- [commands.md](./commands.md)：允许使用的本地命令和执行原则。
- [testing.md](./testing.md)：测试命名、范围和验证策略。
- [git.md](./git.md)：分支命名、提交信息、合并流程和协作习惯。
- [ai-collaboration.md](./ai-collaboration.md)：AI 协作、变更边界和交付要求。

## 维护原则

- 规范服务于当前前台项目，不为未启动的后台、后端或数据库场景提前设计。
- 更新规范时优先补充可执行约束，避免抽象口号。
- 单个规范文件不宜过长；当内容覆盖多个主题时，按主题拆成多个小文件，并在本索引中链接。
- 如果规范与现有代码冲突，先按现有代码确认真实约定，再做最小修订。
