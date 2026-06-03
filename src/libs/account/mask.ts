/**
 * 手机号脱敏：保留前 3 位与后 4 位，如 138****0001。
 * @param phone 原始手机号。
 * @returns 脱敏后的手机号。
 */
export function maskPhone(phone: string): string {
  if (phone.length < 7) {
    return phone;
  }
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

/**
 * 邮箱脱敏：保留本地部分首字符与完整域名，如 a***@qq.com。
 * @param email 原始邮箱。
 * @returns 脱敏后的邮箱。
 */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) {
    return email;
  }
  return `${email.slice(0, 1)}***${email.slice(at)}`;
}
