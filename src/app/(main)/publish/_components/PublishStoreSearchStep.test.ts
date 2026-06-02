import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { findPublishStoreById } from '@/content/mock/publish-review';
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

type SearchStepProps = Parameters<typeof PublishStoreSearchStep>[0] & {
  searchKeyword: string;
};

const copy = appCopy.publishReviewPage.storeSearch;

function renderSearchStep(overrides: Partial<SearchStepProps> = {}) {
  const props: SearchStepProps = {
    keyword: '',
    onBack: vi.fn(),
    onCreatePending: vi.fn(),
    onKeywordChange: vi.fn(),
    onScopeChange: vi.fn(),
    onSelectStore: vi.fn(),
    scope: 'all',
    searchKeyword: '',
    ...overrides,
  };

  return renderToStaticMarkup(createElement(PublishStoreSearchStep, props));
}

describe('PublishStoreSearchStep', () => {
  it('does not show search results while the typed keyword is still waiting for debounce', () => {
    const store = findPublishStoreById('shop-2');
    expect(store).toBeDefined();
    if (!store) {
      return;
    }

    const html = renderSearchStep({ keyword: store.name, searchKeyword: '' });

    expect(html).toContain(`value="${store.name}"`);
    expect(html).not.toContain(copy.resultSectionTitle);
    expect(html).not.toContain(copy.selectAriaLabel(store.name));
  });

  it('uses the debounced keyword to render search results', () => {
    const store = findPublishStoreById('shop-2');
    expect(store).toBeDefined();
    if (!store) {
      return;
    }

    const html = renderSearchStep({ keyword: store.name, searchKeyword: store.name });

    expect(html).toContain(copy.resultSectionTitle);
    expect(html).toContain(copy.resultCountTemplate(1));
    expect(html).toContain(copy.selectAriaLabel(store.name));
  });
});
