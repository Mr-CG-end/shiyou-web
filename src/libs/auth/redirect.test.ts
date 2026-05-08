import { describe, expect, it } from 'vitest';
import { safeRedirect } from './redirect';

describe('safeRedirect', () => {
  it('returns the default path for null input', () => {
    expect(safeRedirect(null)).toBe('/');
  });

  it('returns the default path for an empty string', () => {
    expect(safeRedirect('')).toBe('/');
  });

  it('returns the default path for whitespace-only input', () => {
    expect(safeRedirect('   ')).toBe('/');
  });

  it('returns the default path for an absolute URL', () => {
    expect(safeRedirect('https://evil.com')).toBe('/');
  });

  it('returns the default path for a protocol-relative URL', () => {
    expect(safeRedirect('//evil.com')).toBe('/');
  });

  it('returns the default path for a backslash-prefixed path', () => {
    expect(safeRedirect('/\\evil.com')).toBe('/');
  });

  it('returns the default path for a path with embedded scheme', () => {
    expect(safeRedirect('/javascript:alert(1)')).toBe('/');
  });

  it('returns a single-segment internal path unchanged', () => {
    expect(safeRedirect('/profile')).toBe('/profile');
  });

  it('returns a multi-segment internal path unchanged', () => {
    expect(safeRedirect('/post/publish')).toBe('/post/publish');
  });

  it('preserves query strings and fragments', () => {
    expect(safeRedirect('/feed?tab=hot#top')).toBe('/feed?tab=hot#top');
  });
});
