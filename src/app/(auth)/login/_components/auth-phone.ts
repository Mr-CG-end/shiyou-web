import { sanitizePhone } from '@/validations/auth';

export function normalizeSharedAuthPhone(value: string): string {
  return sanitizePhone(value);
}

export function shouldResetPhoneCodeState(sentPhone: string | null, currentPhone: string): boolean {
  return sentPhone !== null && sentPhone !== normalizeSharedAuthPhone(currentPhone);
}
