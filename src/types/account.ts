/** `GET /users/account_info` 映射后的账号安全信息。 */
export type AccountInfo = {
  /** 绑定手机号，明文（展示时脱敏） */
  phone: string;
  /** 绑定邮箱，"" 表示未绑定 */
  email: string;
  /** 是否已设置登录密码（false → 文案显示「设置密码」） */
  hasPassword: boolean;
};
