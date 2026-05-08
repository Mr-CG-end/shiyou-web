const DEFAULT_REDIRECT = '/';

/**
 * Resolve a safe in-app redirect target from an arbitrary input.
 * Only allows paths that begin with a single forward slash and reside on the
 * same origin. Protocol-relative paths, absolute URLs, and backslash variants
 * fall back to the application root.
 * @param raw Raw redirect string from URL search params or other untrusted sources.
 * @returns A safe in-app path, defaulting to '/'.
 */
export function safeRedirect(raw: string | null | undefined): string {
  if (!raw) {
    return DEFAULT_REDIRECT;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return DEFAULT_REDIRECT;
  }

  if (!trimmed.startsWith('/')) {
    return DEFAULT_REDIRECT;
  }

  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return DEFAULT_REDIRECT;
  }

  if (/^\/[a-z][\w+.-]*:/i.test(trimmed)) {
    return DEFAULT_REDIRECT;
  }

  return trimmed;
}
