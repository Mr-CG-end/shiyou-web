import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RankingsSchoolRequiredState } from './RankingsStatusFallback';

describe('RankingsSchoolRequiredState', () => {
  it('links users to the home page to select a school', () => {
    const html = renderToStaticMarkup(createElement(RankingsSchoolRequiredState));

    expect(html).toContain('请先选择学校，再查看校内榜单');
    expect(html).toContain('href="/"');
    expect(html).toContain('返回首页选择学校');
    expect(html).not.toContain('重新加载');
  });
});
