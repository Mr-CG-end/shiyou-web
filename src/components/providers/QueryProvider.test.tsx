import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QueryProvider } from './QueryProvider';

describe('QueryProvider', () => {
  it('renders children', () => {
    expect(renderToString(<QueryProvider>cache ready</QueryProvider>)).toContain('cache ready');
  });
});
