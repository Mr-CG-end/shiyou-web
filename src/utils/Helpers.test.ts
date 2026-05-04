import { describe, expect, it } from 'vitest';
import { getBaseUrl } from './Helpers';

describe('getBaseUrl', () => {
  it('returns local URL by default', () => {
    expect(getBaseUrl()).toBe('http://localhost:3000');
  });
});
