import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import GuideFeastPage from './page';

vi.mock('../../publish/_components/PublishStepHeader', async () => {
  const React = await import('react');

  return {
    PublishStepHeader: ({ title }: { title: string }) => React.createElement('header', null, title),
  };
});

describe('GuideFeastPage', () => {
  it('renders the feast guide instead of the coming soon placeholder', () => {
    const html = renderToStaticMarkup(createElement(GuideFeastPage));

    expect(html).toContain('大学城美食地图');
    expect(html).toContain(appCopy.guideFeastPage.kicker);
    expect(html).toContain('去发布真实评价');
    expect(html).toContain(appCopy.guideFeastPage.navTitle);
    expect(html).not.toContain('敬请期待');
  });
});
