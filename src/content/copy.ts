export const appCopy = {
  appName: '食友 ShiYou',
  appDescription: '新乡市高校周边真实美食评价与发现社区',
  homePage: {
    eyebrow: '食友 ShiYou',
    title: '新乡高校周边今天吃什么',
    loginLink: '登录',
    featureItems: ['新乡高校周边店铺发现', '真实评价与消费体验沉淀', '按位置、热度和类别快速筛选'],
    scopeNote:
      '前台当前只保留中文单语言页面。登录注册将对接自研手机号验证码、手机号密码和人机验证接口。',
  },
  authPage: {
    eyebrow: '登录 / 注册',
    title: '欢迎来到食友',
    description: '后续将按照登录注册流程图接入自研手机号验证码、密码登录和人机验证接口。',
    modes: ['手机号验证码登录', '手机号密码登录', '手机号验证码注册'],
    boundaryNote:
      '本页面只负责前端表单和状态承接；验证码发送、密码校验、Token 签发和风控判断由后端接口负责。',
  },
  globalError: {
    title: '页面出现异常',
    description: '当前页面暂时无法正常显示。你可以刷新页面，或返回首页后重新进入。',
    digestLabel: '错误编号',
    reloadButton: '重新加载',
  },
};
