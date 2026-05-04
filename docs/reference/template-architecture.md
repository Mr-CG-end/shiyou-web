# Template architecture reference

本文只记录食友 ShiYou 前台仓库从上游 Next.js Boilerplate 剥离后的结论，不再保留模板项目的完整技术栈、目录树或配置清单。

## 当前结论

- 本仓库只负责前台 H5/Web 页面、交互、样式、中文文案、前端状态和 API 对接契约或 mock。
- 本仓库不实现后台管理端、后端服务、数据库、RBAC、服务端权限校验、短信/邮箱发送、文件存储、审核任务或榜单计算任务。
- 本仓库不采用 Drizzle/ORM/migrations、Clerk、Arcjet、Sentry、next-intl 多语言或 Crowdin 翻译流程。
- 前台认证只对接自研手机号验证码 / 密码登录接口。
- 用户可见文案按中文单语言集中管理，不做多语言路由、翻译文件拆分或翻译平台同步。

## 清理说明

上游模板中的数据库迁移、托管认证、安全防护、错误监控和多语言同步链路已经不作为当前项目实现范围。后续如需查看当前项目边界，应优先阅读：

- `docs/product/frontend-scope.md`
- `docs/product/requirements.md`
- `docs/conventions/README.md`
