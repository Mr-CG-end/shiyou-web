import { getAuthDeviceId } from '@/libs/auth/device';
import type {
  AuthApiResult,
  AuthError,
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
   * The Go backend currently serializes time.Duration as nanoseconds,
   * so 900_000_000_000 means 15 minutes. This is not an absolute timestamp.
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
    case 2001: {
      return { code: 'captcha_invalid', message };
    }
    case 2002: {
      return { code: 'captcha_required', message };
    }
    case 2005: {
      return { code: 'code_invalid', message };
    }
    case 2101: {
      return { code: 'phone_invalid', message };
    }
    case 2102: {
      return { code: 'credentials_invalid', message };
    }
    case 2103: {
      return { code: 'code_invalid', message };
    }
    case 2104: {
      return { code: 'code_expired', message };
    }
    case 2105: {
      return { code: 'captcha_required', message };
    }
    case 2106: {
      return { code: 'account_banned', message };
    }
    case 2107: {
      return { code: 'phone_locked', message };
    }
    case 2108: {
      return { code: 'send_failed', message };
    }
    case 2109: {
      return { code: 'captcha_invalid', message };
    }
    case 2110: {
      return { code: 'account_deactivated', message };
    }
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
