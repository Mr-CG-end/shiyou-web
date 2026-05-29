const AUTH_REQUIRED_PREFIXES = ['/notifications', '/profile', '/publish'] as const;

export function isAuthRequiredPath(pathname: string): boolean {
  return AUTH_REQUIRED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function buildLoginRedirectHref(pathname: string, search: string): string {
  const returnTo = `${pathname}${search}`;
  return `/login?redirect=${encodeURIComponent(returnTo)}`;
}
