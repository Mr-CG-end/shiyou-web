import { describe, expect, it } from 'vitest';
import { isValidEmail } from './account';

describe('isValidEmail', () => {
  it('accepts a normal email', () => {
    expect(isValidEmail('abc@qq.com')).toBe(true);
  });

  it('rejects strings without @ or domain', () => {
    expect(isValidEmail('abc')).toBe(false);
    expect(isValidEmail('abc@')).toBe(false);
    expect(isValidEmail('abc@qq')).toBe(false);
  });
});
