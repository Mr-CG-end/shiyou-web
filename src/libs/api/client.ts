import { Env } from '@/libs/Env';
import type { AuthApiResult, AuthError } from '@/types/auth';

const BACKEND_PROXY_PREFIX = '/api/backend';

export type BackendApiEnvelope<TData> = {
  code: number | string;
  message: string;
  data: TData | null;
};

function makeNetworkError(message: string): { ok: false; error: AuthError } {
  return { ok: false, error: { code: 'network_error', message } };
}

function isValidEnvelope<TData>(value: unknown): value is AuthApiResult<TData> {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const envelope = value as { ok?: unknown };
  if (typeof envelope.ok !== 'boolean') {
    return false;
  }
  if (envelope.ok) {
    return 'data' in envelope;
  }
  const errorCandidate = (value as { error?: unknown }).error;
  return (
    !!errorCandidate &&
    typeof errorCandidate === 'object' &&
    typeof (errorCandidate as { code?: unknown }).code === 'string' &&
    typeof (errorCandidate as { message?: unknown }).message === 'string'
  );
}

function isValidBackendEnvelope<TData>(value: unknown): value is BackendApiEnvelope<TData> {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const envelope = value as {
    code?: unknown;
    message?: unknown;
  };
  return (
    (typeof envelope.code === 'number' || typeof envelope.code === 'string') &&
    typeof envelope.message === 'string'
  );
}

function resolveApiUrl(url: string): string {
  if (/^[a-z][a-z\d+\-.]*:\/\//i.test(url) || !Env.NEXT_PUBLIC_API_BASE_URL) {
    return url;
  }

  if (typeof window !== 'undefined') {
    return `${BACKEND_PROXY_PREFIX}${url.startsWith('/') ? url : `/${url}`}`;
  }

  return new URL(url, Env.NEXT_PUBLIC_API_BASE_URL).toString();
}

/**
 * POST a JSON body to an API endpoint and parse a unified
 * `AuthApiResult` envelope from the response.
 * Network or parse failures collapse to an `AuthError` with code `network_error`.
 * @param url Same-origin path or full URL to call.
 * @param body Plain object that will be serialized to JSON.
 * @returns A promise that resolves to the parsed result envelope.
 */
export async function postJson<TData>(
  url: string,
  body: Record<string, unknown>,
): Promise<AuthApiResult<TData>> {
  let response: Response;
  try {
    response = await fetch(resolveApiUrl(url), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return makeNetworkError('网络异常，请检查网络后重试');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return makeNetworkError('服务返回内容异常，请稍后重试');
  }

  if (!isValidEnvelope<TData>(payload)) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  return payload;
}

export async function postBackendJson<TData>(
  url: string,
  body: Record<string, unknown>,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  let response: Response;
  try {
    response = await fetch(resolveApiUrl(url), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return makeNetworkError('网络异常，请检查网络后重试');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return makeNetworkError('服务返回内容异常，请稍后重试');
  }

  if (!isValidBackendEnvelope<TData>(payload)) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  return { ok: true, data: payload };
}

export async function getBackendJson<TData>(
  url: string,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  let response: Response;
  try {
    response = await fetch(resolveApiUrl(url), {
      method: 'GET',
      credentials: 'include',
    });
  } catch {
    return makeNetworkError('网络异常，请检查网络后重试');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return makeNetworkError('服务返回内容异常，请稍后重试');
  }

  if (!isValidBackendEnvelope<TData>(payload)) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  return { ok: true, data: payload };
}
