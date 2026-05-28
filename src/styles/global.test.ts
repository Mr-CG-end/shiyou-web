import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('global antd-mobile gesture styles', () => {
  it('declares touch-action for PullToRefresh gesture target', () => {
    const source = readFileSync(join(import.meta.dirname, 'global.css'), 'utf-8');

    expect(source).toMatch(/\.adm-pull-to-refresh\s*\{[\s\S]*touch-action:\s*pan-y;/);
  });
});
