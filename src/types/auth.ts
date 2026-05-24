type AuthUser = {
  id: string;
  phone: string;
  nickname: string;
  avatarUrl?: string;
};

export type AuthSession = {
  token: string;
  /**
   * Current backend returns this as a Go time.Duration in nanoseconds
   * (for example, 900_000_000_000 means 15 minutes), not a timestamp.
   */
  accessTokenExpire: number;
  issuedAt: number;
  user?: AuthUser;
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
  isNewUser?: boolean;
};

export type LoginByPasswordRequest = {
  phone: string;
  password: string;
  captchaToken?: string;
};

export type LoginByPasswordResponse = {
  session: AuthSession;
};

export type CaptchaScene = 'login_sms' | 'login_password';

export type RequestCaptchaChallengeRequest = {
  scene: CaptchaScene;
};

export type RequestCaptchaChallengeResponse = {
  captchaId: string;
  scene: CaptchaScene;
  imageUrl: string;
  thumbUrl: string;
  thumbWidth: number;
  thumbHeight: number;
  thumbX: number;
  thumbY: number;
};

export type VerifyCaptchaChallengeRequest = {
  captchaId: string;
  scene: CaptchaScene;
  x: number;
  y: number;
};

export type VerifyCaptchaChallengeResponse = {
  captchaToken?: string;
};

export type RefreshAuthTokenRequest = {
  token: string;
};

export type RefreshAuthTokenResponse = {
  token: string;
  /**
   * Current backend returns this as a Go time.Duration in nanoseconds,
   * matching AuthSession.accessTokenExpire.
   */
  accessTokenExpire: number;
};
