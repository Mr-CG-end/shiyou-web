import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('MyReviewItem', () => {
  it('closes the action sheet after selecting delete', () => {
    const source = readFileSync(join(import.meta.dirname, 'MyReviewItem.tsx'), 'utf-8');

    expect(source).toContain('closeOnAction: true');
  });
});
