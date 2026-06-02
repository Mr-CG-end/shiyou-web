import { describe, expect, it } from 'vitest';
import { maskEmail, maskPhone } from './mask';

describe('maskPhone', () => {
  it('keeps first 3 and last 4 digits', () => {
    expect(maskPhone('13800000001')).toBe('138****0001');
  });

  it('returns short inputs unchanged', () => {
    expect(maskPhone('123')).toBe('123');
  });
});

describe('maskEmail', () => {
  it('keeps the first local char and the domain', () => {
    expect(maskEmail('abcde@qq.com')).toBe('a***@qq.com');
  });

  it('returns inputs without @ unchanged', () => {
    expect(maskEmail('not-an-email')).toBe('not-an-email');
  });

  it('returns empty string unchanged', () => {
    expect(maskEmail('')).toBe('');
  });
});
