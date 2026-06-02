const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Check whether a candidate is a plausibly valid email address.
 * @param value Raw email input.
 * @returns True when the value matches a basic email pattern.
 */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}
