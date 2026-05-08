type AuthUser = {
  id: string;
  phone: string;
  nickname: string;
  avatarUrl?: string;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
  issuedAt: number;
};

type AuthErrorCode =
  | 'phone_invalid'
  | 'code_invalid'
  | 'code_expired'
  | 'credentials_invalid'
  | 'password_not_set'
  | 'captcha_required'
  | 'captcha_invalid'
  | 'rate_limited'
  | 'account_banned'
  | 'account_deactivated'
  | 'phone_locked'
  | 'send_failed'
  | 'network_error'
  | 'unknown';

export type AuthError = {
  code: AuthErrorCode;
  message: string;
  bannedReason?: string;
  bannedUntil?: string;
};

export type AuthApiResult<T> = { ok: true; data: T } | { ok: false; error: AuthError };

export type SendCodeRequest = {
  phone: string;
  captchaToken?: string;
};

export type SendCodeResponse = {
  cooldownSeconds: number;
};

export type LoginByCodeRequest = {
  phone: string;
  code: string;
};

export type LoginByCodeResponse = {
  session: AuthSession;
  isNewUser: boolean;
};

export type LoginByPasswordRequest = {
  phone: string;
  password: string;
  captchaToken?: string;
};

export type LoginByPasswordResponse = {
  session: AuthSession;
};
