import type { AuthApiResult, AuthError } from '@/types/auth';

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

/**
 * POST a JSON body to a same-origin endpoint and parse a unified
 * `AuthApiResult` envelope from the response.
 * Network or parse failures collapse to an `AuthError` with code `network_error`.
 * @param url Absolute path or full URL to call.
 * @param body Plain object that will be serialized to JSON.
 * @returns A promise that resolves to the parsed result envelope.
 */
export async function postJson<TData>(
  url: string,
  body: Record<string, unknown>,
): Promise<AuthApiResult<TData>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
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
