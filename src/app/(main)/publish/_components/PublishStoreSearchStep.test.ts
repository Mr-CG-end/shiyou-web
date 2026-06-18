import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PublishStoreSearchStep } from './PublishStoreSearchStep';

vi.mock('next/image', async () => {
  const React = await import('react');
  return {
    default: (props: { alt?: string; className?: string; sizes?: string; src: string }) =>
      React.createElement('img', props),
  };
});

vi.mock('./PublishStepHeader', async () => {
  const React = await import('react');
  return {
    PublishStepHeader: ({ title }: { title: string }) => React.createElement('header', null, title),
  };
});

// 搜索结果通过 effect 异步拉取；SSR 静态渲染不跑 effect，这里只校验渲染分支逻辑。
vi.mock('@/libs/api/search', () => ({
  getSearchResults: vi.fn(),
}));

type SearchStepProps = Parameters<typeof PublishStoreSearchStep>[0] & {
  searchKeyword: string;
};

const copy = appCopy.publishReviewPage.storeSearch;

function renderSearchStep(overrides: Partial<SearchStepProps> = {}) {
  const props: SearchStepProps = {
    isSchoolReady: true,
    keyword: '',
    onBack: vi.fn(),
    onCreatePending: vi.fn(),
    onKeywordChange: vi.fn(),
    onScopeChange: vi.fn(),
    onSelectStore: vi.fn(),
    scope: 'all',
    searchKeyword: '',
    schoolId: 4,
    ...overrides,
  };

  return renderToStaticMarkup(createElement(PublishStoreSearchStep, props));
}

describe('PublishStoreSearchStep', () => {
  it('shows the create-pending prompt and no result section before a keyword is entered', () => {
    const html = renderSearchStep({ keyword: '', searchKeyword: '' });

    expect(html).toContain(copy.nearbySectionTitle);
    expect(html).toContain(copy.notFoundCardTitle);
    expect(html).not.toContain(copy.resultSectionTitle);
  });

  it('reflects the typed keyword in the input while debounce is pending', () => {
    const html = renderSearchStep({ keyword: '热涛食堂', searchKeyword: '' });

    expect(html).toContain('value="热涛食堂"');
    expect(html).toContain(copy.nearbySectionTitle);
    expect(html).not.toContain(copy.resultSectionTitle);
  });

  it('renders the result section header once the debounced keyword is present', () => {
    const html = renderSearchStep({ keyword: '热涛食堂', searchKeyword: '热涛食堂' });

    expect(html).toContain(copy.resultSectionTitle);
    expect(html).not.toContain(copy.nearbySectionTitle);
    // 不再展示「最近发布过」入口。
    expect(html).not.toContain('最近发布过');
  });
});
