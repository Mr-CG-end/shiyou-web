import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appCopy } from '@/content/copy';
import GuideFeastPage from './page';

describe('GuideFeastPage', () => {
  it('renders the feast guide instead of the coming soon placeholder', () => {
    const html = renderToStaticMarkup(createElement(GuideFeastPage));

    expect(html).toContain('大学城美食地图');
    expect(html).toContain(appCopy.guideFeastPage.kicker);
    expect(html).toContain('去发布真实评价');
    expect(html).toContain('href="/"');
    expect(html).not.toContain('敬请期待');
  });
});
