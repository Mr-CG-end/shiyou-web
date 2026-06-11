import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('PublishLocationPickerClient search input', () => {
  it('hides the native search clear button because the page renders its own clear action', () => {
    const source = readFileSync(
      join(import.meta.dirname, 'PublishLocationPickerClient.tsx'),
      'utf-8',
    );

    expect(source).toContain('[&::-webkit-search-cancel-button]:hidden');
  });

  it('returns to the pending store form explicitly instead of depending on browser history', () => {
    const source = readFileSync(
      join(import.meta.dirname, 'PublishLocationPickerClient.tsx'),
      'utf-8',
    );

    expect(source).toContain("router.replace('/publish?step=pendingStore')");
    expect(source).not.toContain('router.back()');
  });
});
