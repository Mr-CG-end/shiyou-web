import { Env } from '@/libs/Env';
import type { AuthApiResult, AuthError } from '@/types/auth';

const BACKEND_PROXY_PREFIX = '/api/backend';

/**
 * Refresh-token endpoint. A 401 here means the refresh itself failed, so it must
 * never trigger the auth-expired retry (which calls `restoreSession` again and
 * would deadlock against its in-flight single-flight promise).
 */
const AUTH_REFRESH_PATH = '/api/v1/auth/refresh';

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

async function getCachedAccessToken(): Promise<string | null> {
  const { getSession } = await import('@/libs/auth/session');
  return getSession()?.token ?? null;
}

async function restoreAccessToken(): Promise<string | null> {
  const { refreshSession } = await import('@/libs/auth/session');
  const session = await refreshSession();
  return session?.token ?? null;
}

function isAuthExpiredEnvelope(value: BackendApiEnvelope<unknown>, response: Response): boolean {
  return response.status === 401 || Number(value.code) === 10_002;
}

async function buildBackendHeaders(options: {
  contentType?: string;
  token?: string | null;
}): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (options.contentType) {
    headers['Content-Type'] = options.contentType;
  }

  const token = options.token === undefined ? await getCachedAccessToken() : options.token;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestBackendJson<TData>(
  url: string,
  init: {
    body?: string;
    contentType?: string;
    method: 'GET' | 'PUT' | 'POST' | 'DELETE';
  },
  token?: string | null,
): Promise<{ envelope: BackendApiEnvelope<TData> | null; response: Response } | null> {
  let response: Response;
  try {
    response = await fetch(resolveApiUrl(url), {
      method: init.method,
      credentials: 'include',
      headers: await buildBackendHeaders({ contentType: init.contentType, token }),
      ...(init.body === undefined ? {} : { body: init.body }),
    });
  } catch {
    return null;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { envelope: null, response };
  }

  return {
    envelope: isValidBackendEnvelope<TData>(payload) ? payload : null,
    response,
  };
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

async function requestBackendFormData<TData>(
  url: string,
  formData: FormData,
  token?: string | null,
): Promise<{ envelope: BackendApiEnvelope<TData> | null; response: Response } | null> {
  let response: Response;
  try {
    response = await fetch(resolveApiUrl(url), {
      method: 'POST',
      credentials: 'include',
      // 不手动设置 Content-Type，交给浏览器补上带 boundary 的 multipart/form-data。
      headers: await buildBackendHeaders({ token }),
      body: formData,
    });
  } catch {
    return null;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { envelope: null, response };
  }

  return {
    envelope: isValidBackendEnvelope<TData>(payload) ? payload : null,
    response,
  };
}

/**
 * POST a `multipart/form-data` body (e.g. file upload) to the backend and parse
 * the unified envelope. Mirrors `postBackendJson`'s auth-refresh retry behavior.
 * @param url Backend path relative to the API base (proxied on the client).
 * @param formData The multipart payload to send as-is.
 * @returns A promise resolving to the parsed backend envelope result.
 */
export async function postBackendFormData<TData>(
  url: string,
  formData: FormData,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  const first = await requestBackendFormData<TData>(url, formData);
  if (first === null) {
    return makeNetworkError('网络异常，请检查网络后重试');
  }
  if (first.envelope === null) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  if (isAuthExpiredEnvelope(first.envelope, first.response)) {
    const refreshedToken = await restoreAccessToken();
    if (refreshedToken) {
      const retry = await requestBackendFormData<TData>(url, formData, refreshedToken);
      if (retry === null) {
        return makeNetworkError('网络异常，请检查网络后重试');
      }
      if (retry.envelope === null) {
        return makeNetworkError('服务返回格式异常，请稍后重试');
      }
      return { ok: true, data: retry.envelope };
    }
  }

  return { ok: true, data: first.envelope };
}

export async function postBackendJson<TData>(
  url: string,
  body: Record<string, unknown>,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  const serializedBody = JSON.stringify(body);
  const first = await requestBackendJson<TData>(url, {
    method: 'POST',
    contentType: 'application/json',
    body: serializedBody,
  });
  if (first === null) {
    return makeNetworkError('网络异常，请检查网络后重试');
  }
  if (first.envelope === null) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  if (url !== AUTH_REFRESH_PATH && isAuthExpiredEnvelope(first.envelope, first.response)) {
    const refreshedToken = await restoreAccessToken();
    if (refreshedToken) {
      const retry = await requestBackendJson<TData>(
        url,
        {
          method: 'POST',
          contentType: 'application/json',
          body: serializedBody,
        },
        refreshedToken,
      );
      if (retry === null) {
        return makeNetworkError('网络异常，请检查网络后重试');
      }
      if (retry.envelope === null) {
        return makeNetworkError('服务返回格式异常，请稍后重试');
      }
      return { ok: true, data: retry.envelope };
    }
  }

  return { ok: true, data: first.envelope };
}

export async function getBackendJson<TData>(
  url: string,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  const first = await requestBackendJson<TData>(url, { method: 'GET' });
  if (first === null) {
    return makeNetworkError('网络异常，请检查网络后重试');
  }
  if (first.envelope === null) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  if (isAuthExpiredEnvelope(first.envelope, first.response)) {
    const refreshedToken = await restoreAccessToken();
    if (refreshedToken) {
      const retry = await requestBackendJson<TData>(url, { method: 'GET' }, refreshedToken);
      if (retry === null) {
        return makeNetworkError('网络异常，请检查网络后重试');
      }
      if (retry.envelope === null) {
        return makeNetworkError('服务返回格式异常，请稍后重试');
      }
      return { ok: true, data: retry.envelope };
    }
  }

  return { ok: true, data: first.envelope };
}

export async function putBackendJson<TData>(
  url: string,
  body: Record<string, unknown>,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  const serializedBody = JSON.stringify(body);
  const first = await requestBackendJson<TData>(url, {
    method: 'PUT',
    contentType: 'application/json',
    body: serializedBody,
  });
  if (first === null) {
    return makeNetworkError('网络异常，请检查网络后重试');
  }
  if (first.envelope === null) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  if (isAuthExpiredEnvelope(first.envelope, first.response)) {
    const refreshedToken = await restoreAccessToken();
    if (refreshedToken) {
      const retry = await requestBackendJson<TData>(
        url,
        {
          method: 'PUT',
          contentType: 'application/json',
          body: serializedBody,
        },
        refreshedToken,
      );
      if (retry === null) {
        return makeNetworkError('网络异常，请检查网络后重试');
      }
      if (retry.envelope === null) {
        return makeNetworkError('服务返回格式异常，请稍后重试');
      }
      return { ok: true, data: retry.envelope };
    }
  }

  return { ok: true, data: first.envelope };
}

export async function deleteBackendJson<TData>(
  url: string,
): Promise<AuthApiResult<BackendApiEnvelope<TData>>> {
  const first = await requestBackendJson<TData>(url, {
    method: 'DELETE',
  });
  if (first === null) {
    return makeNetworkError('网络异常，请检查网络后重试');
  }
  if (first.envelope === null) {
    return makeNetworkError('服务返回格式异常，请稍后重试');
  }

  if (isAuthExpiredEnvelope(first.envelope, first.response)) {
    const refreshedToken = await restoreAccessToken();
    if (refreshedToken) {
      const retry = await requestBackendJson<TData>(
        url,
        {
          method: 'DELETE',
        },
        refreshedToken,
      );
      if (retry === null) {
        return makeNetworkError('网络异常，请检查网络后重试');
      }
      if (retry.envelope === null) {
        return makeNetworkError('服务返回格式异常，请稍后重试');
      }
      return { ok: true, data: retry.envelope };
    }
  }

  return { ok: true, data: first.envelope };
}
