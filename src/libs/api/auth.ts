import { getAuthDeviceId } from '@/libs/auth/device';
import type {
  AuthApiResult,
  AuthError,
  ChangePhoneByEmailRequest,
  LoginByCodeRequest,
  LoginByCodeResponse,
  LoginByPasswordRequest,
  LoginByPasswordResponse,
  RefreshAuthTokenRequest,
  RefreshAuthTokenResponse,
  RequestCaptchaChallengeRequest,
  RequestCaptchaChallengeResponse,
  SendCodeRequest,
  SendCodeResponse,
  VerifyCaptchaChallengeRequest,
  VerifyCaptchaChallengeResponse,
} from '@/types/auth';
import type { BackendApiEnvelope } from './client';
import { postBackendJson } from './client';

const DEFAULT_SMS_COOLDOWN_SECONDS = 60;

type BackendTokenData = {
  AccessToken?: unknown;
  /**
   * Access token lifetime as a duration in seconds (e.g. 900 means 15 minutes),
   * not an absolute timestamp.
   */
  AccessTokenExpire?: unknown;
};

type BackendSendCodeData = {
  cooldown_seconds?: unknown;
};

type BackendCaptchaChallengeData = {
  id?: unknown;
  thumb_width?: unknown;
  thumb_height?: unknown;
  thumb_x?: unknown;
  thumb_y?: unknown;
  image?: unknown;
  thumb?: unknown;
};

type BackendCaptchaVerifyData = string | { captcha_token?: unknown };

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function mapBackendError(code: number | string, message: string): AuthError {
  const numericCode = typeof code === 'number' ? code : Number(code);
  switch (numericCode) {
    // —— 验证码模块 (2001-2099) ——
    case 2001: {
      // 图形化验证码校验失败
      return { code: 'captcha_invalid', message };
    }
    case 2002: {
      // 已有图形验证身份凭证，不需要再次人机验证
      return { code: 'captcha_not_needed', message };
    }
    case 2003: {
      // 图形验证码不存在（题目已过期/失效），需重新获取并验证
      return { code: 'captcha_invalid', message };
    }
    case 2005: {
      // 短信验证码错误或已过期
      return { code: 'code_invalid', message };
    }
    case 2006: {
      // 短信验证码请求太频繁
      return { code: 'rate_limited', message };
    }
    case 2007: {
      // 需要人机验证
      return { code: 'captcha_required', message };
    }
    // —— 用户模块 (2101-2199) ——
    case 2101: {
      // 用户不存在：密码登录不暴露账号是否存在，按凭证错误处理
      return { code: 'credentials_invalid', message };
    }
    case 2102: {
      // 账号或密码错误
      return { code: 'credentials_invalid', message };
    }
    case 2105: {
      // 用户已被封禁
      return { code: 'account_banned', message };
    }
    case 2110: {
      // 密码登录失败次数过多，需人机验证
      return { code: 'captcha_required', message };
    }
    case 2111: {
      // 账号注销中
      return { code: 'account_deactivated', message };
    }
    // 其余码登录流程不会出现，归为通用错误：
    // 2004 验证码场景不合理、2103 两次密码不一致、2104 新旧密码相同、
    // 2106 手机号已存在、2107-2109 管理端封禁操作
    default: {
      return { code: 'unknown', message };
    }
  }
}

function mapBackendResult<TBackend, TFrontend>(
  result: AuthApiResult<BackendApiEnvelope<TBackend>>,
  mapper: (data: TBackend | null) => TFrontend | null,
): AuthApiResult<TFrontend> {
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  if (result.data.code !== 200) {
    return {
      ok: false,
      error: mapBackendError(result.data.code, result.data.message),
    };
  }

  const mapped = mapper(result.data.data);
  return mapped === null ? makeUnknownError() : { ok: true, data: mapped };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mapBackendTokenToSession(data: BackendTokenData | null): LoginByPasswordResponse | null {
  if (data === null) {
    return null;
  }
  if (typeof data.AccessToken !== 'string' || typeof data.AccessTokenExpire !== 'number') {
    return null;
  }

  return {
    session: {
      token: data.AccessToken,
      accessTokenExpire: data.AccessTokenExpire,
      issuedAt: Date.now(),
    },
  };
}

/**
 * Request a verification SMS for the supplied phone number.
 * @param payload Phone number gathered from the form.
 * @returns API result envelope describing cooldown or error details.
 */
export async function sendVerificationCode(
  payload: SendCodeRequest,
): Promise<AuthApiResult<SendCodeResponse>> {
  const result = await postBackendJson<BackendSendCodeData>('/api/v1/sms_captcha', {
    phone: payload.phone,
    scene: 'login_sms',
    device_id: getAuthDeviceId(),
  });

  return mapBackendResult(result, (data) => {
    if (data !== null && typeof data.cooldown_seconds === 'number') {
      return { cooldownSeconds: data.cooldown_seconds };
    }
    return { cooldownSeconds: DEFAULT_SMS_COOLDOWN_SECONDS };
  });
}

/**
 * Submit phone + verification code to log in or auto-register the account.
 * @param payload Phone and verification code from the verification form.
 * @returns API result envelope containing the session and new-user flag.
 */
export async function loginByCode(
  payload: LoginByCodeRequest,
): Promise<AuthApiResult<LoginByCodeResponse>> {
  const result = await postBackendJson<BackendTokenData>('/api/v1/auth/login_sms', {
    phone: payload.phone,
    code: payload.code,
    device_id: getAuthDeviceId(),
  });

  return mapBackendResult(result, (data) => {
    const mapped = mapBackendTokenToSession(data);
    return mapped ? { ...mapped, isNewUser: false } : null;
  });
}

/**
 * Submit phone + password to log in.
 * @param payload Phone, password, and optional captcha token from the password form.
 * @returns API result envelope containing the session on success.
 */
export async function loginByPassword(
  payload: LoginByPasswordRequest,
): Promise<AuthApiResult<LoginByPasswordResponse>> {
  const result = await postBackendJson<BackendTokenData>('/api/v1/auth/login_password', {
    phone: payload.phone,
    password: payload.password,
    device_id: getAuthDeviceId(),
  });

  return mapBackendResult(result, mapBackendTokenToSession);
}

export async function changePhoneByEmail(
  payload: ChangePhoneByEmailRequest,
): Promise<AuthApiResult<true>> {
  const result = await postBackendJson<unknown>('/api/v1/auth/change_phone_by_email', {
    email: payload.email,
    new_phone: payload.newPhone,
    code: payload.code,
  });

  return mapBackendResult(result, () => true);
}

export async function requestCaptchaChallenge(
  payload: RequestCaptchaChallengeRequest,
): Promise<AuthApiResult<RequestCaptchaChallengeResponse>> {
  const result = await postBackendJson<BackendCaptchaChallengeData>('/api/v1/graph_captcha', {
    scene: payload.scene,
    device_id: getAuthDeviceId(),
  });

  return mapBackendResult(result, (data) => {
    if (data === null) {
      return null;
    }
    if (
      typeof data.id !== 'string' ||
      typeof data.image !== 'string' ||
      typeof data.thumb !== 'string' ||
      typeof data.thumb_width !== 'number' ||
      typeof data.thumb_height !== 'number' ||
      typeof data.thumb_x !== 'number' ||
      typeof data.thumb_y !== 'number'
    ) {
      return null;
    }
    return {
      captchaId: data.id,
      scene: payload.scene,
      imageUrl: data.image,
      thumbUrl: data.thumb,
      thumbWidth: data.thumb_width,
      thumbHeight: data.thumb_height,
      thumbX: data.thumb_x,
      thumbY: data.thumb_y,
    };
  });
}

export async function verifyCaptchaChallenge(
  payload: VerifyCaptchaChallengeRequest,
): Promise<AuthApiResult<VerifyCaptchaChallengeResponse>> {
  const result = await postBackendJson<BackendCaptchaVerifyData>(
    '/api/v1/graph_captcha/validator',
    {
      id: payload.captchaId,
      x: payload.x,
      y: payload.y,
      scene: payload.scene,
      device_id: getAuthDeviceId(),
    },
  );

  return mapBackendResult(result, (data) => {
    if (typeof data === 'string' && data.length > 0) {
      return { captchaToken: data };
    }
    if (isRecord(data) && typeof data.captcha_token === 'string') {
      return { captchaToken: data.captcha_token };
    }
    return {};
  });
}

export async function refreshAuthToken(
  _payload: RefreshAuthTokenRequest,
): Promise<AuthApiResult<RefreshAuthTokenResponse>> {
  const result = await postBackendJson<BackendTokenData>('/api/v1/auth/refresh', {});

  return mapBackendResult(result, (data) => {
    if (data === null) {
      return null;
    }
    if (typeof data.AccessToken !== 'string' || typeof data.AccessTokenExpire !== 'number') {
      return null;
    }
    return {
      token: data.AccessToken,
      accessTokenExpire: data.AccessTokenExpire,
    };
  });
}
