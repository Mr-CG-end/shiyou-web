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
});
