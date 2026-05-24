export type AuthTabKey = 'phoneCode' | 'password';

export type AuthTabChangeReason = 'direct' | 'forgotPassword';

export function tabKeyFromQuery(value: string | null): AuthTabKey {
  if (value === 'password') {
    return 'password';
  }
  return 'phoneCode';
}

export function tabKeyToQuery(value: AuthTabKey): string {
  return value === 'password' ? 'password' : 'code';
}

export function shouldShowResetPasswordHint(
  nextTab: AuthTabKey,
  reason: AuthTabChangeReason,
): boolean {
  return nextTab === 'phoneCode' && reason === 'forgotPassword';
}
