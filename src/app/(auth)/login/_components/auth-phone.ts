import { sanitizePhone } from '@/validations/auth';

export function normalizeSharedAuthPhone(value: string): string {
  return sanitizePhone(value);
}
