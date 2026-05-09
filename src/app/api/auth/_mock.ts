import { setTimeout as wait } from 'node:timers/promises';
import type { AuthApiResult, AuthError, AuthSession } from '@/types/auth';

const passwordFailureCount = new Map<string, number>();

/**
 * Read and JSON-parse a request body, returning `unknown` so callers can
 * narrow it through schema validation (e.g. zod) without unsafe casts.
 * @param request Incoming Request whose body should be parsed.
 * @returns Parsed JSON value or null when parsing fails.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const raw: unknown = await request.json();
    return raw;
  } catch {
    return null;
  }
}

export const MOCK_PHONE = {
  successOldUser: '13800000000',
  expiredCode: '13800000001',
  passwordCaptchaRequired: '13800000002',
  banned: '13800000003',
  codeCaptchaRequired: '13800000004',
  successNewUser: '13900000000',
};

const ACCEPTED_CODE = '123456';

/**
 * Wait for a small randomized delay to mimic realistic network latency
 * during local development without slowing tests down too much.
 * @returns Promise that resolves after 600~1200 ms.
 */
export async function simulateLatency(): Promise<void> {
  const delay = 600 + Math.random() * 600;
  await wait(delay);
}

/**
 * Build a successful API envelope.
 * @param data Payload returned to the caller.
 * @returns Success-shape envelope.
 */
export function makeSuccess<T>(data: T): AuthApiResult<T> {
  return { ok: true, data };
}

/**
 * Build an error API envelope with the given error code and Chinese message.
 * @param error Error payload to attach to the envelope.
 * @returns Failure-shape envelope.
 */
export function makeFailure(error: AuthError): AuthApiResult<never> {
  return { ok: false, error };
}

/**
 * Increment the in-memory failure counter for a phone and return the new value.
 * Used by the password login mock to decide when to require a captcha challenge.
 * @param phone Phone number associated with the failed attempt.
 * @returns New failure count.
 */
export function incrementPasswordFailure(phone: string): number {
  const next = (passwordFailureCount.get(phone) ?? 0) + 1;
  passwordFailureCount.set(phone, next);
  return next;
}

/**
 * Reset the in-memory failure counter for a phone after a successful login
 * or after a captcha challenge has been satisfied.
 * @param phone Phone number whose counter should be reset.
 */
export function resetPasswordFailure(phone: string): void {
  passwordFailureCount.delete(phone);
}

/**
 * Read the current failure count for a phone without mutating state.
 * @param phone Phone number to inspect.
 * @returns Current failure count, or 0 when unknown.
 */
export function getPasswordFailureCount(phone: string): number {
  return passwordFailureCount.get(phone) ?? 0;
}

function randomNickSuffix(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return suffix;
}

/**
 * Generate a deterministic-looking mock session for a phone number.
 * @param phone User phone number.
 * @param isNewUser Whether the user was just auto-registered.
 * @returns Mock session that satisfies the AuthSession shape.
 */
export function buildMockSession(phone: string, isNewUser: boolean): AuthSession {
  const suffix = phone.slice(-6);
  const id = `u_${suffix}_${isNewUser ? 'new' : 'old'}`;
  const nickname = isNewUser ? `食友${randomNickSuffix()}` : `食友${suffix}`;
  return {
    token: `mock.token.${suffix}.${Date.now().toString(36)}`,
    user: { id, phone, nickname },
    issuedAt: Date.now(),
  };
}

/**
 * Validate that the provided code matches the accepted mock value.
 * @param code Verification code submitted by the user.
 * @returns True when the code is acceptable.
 */
export function isAcceptedCode(code: string): boolean {
  return code === ACCEPTED_CODE;
}
