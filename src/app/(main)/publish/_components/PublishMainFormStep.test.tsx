import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PublishMainFormStep } from './PublishMainFormStep';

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

const copy = appCopy.publishReviewPage;

function renderMainFormStep() {
  return renderToStaticMarkup(
    createElement(PublishMainFormStep, {
      content: '',
      dishCategoriesStatus: 'success',
      dishCategoryOptions: [],
      images: [],
      isPendingStore: false,
      onAddImage: vi.fn(),
      onBack: vi.fn(),
      onChangeStore: vi.fn(),
      onContentChange: vi.fn(),
      onDishCategoryToggle: vi.fn(),
      onOpenVoucherSheet: vi.fn(),
      onPerCapitaChange: vi.fn(),
      onRatingChange: vi.fn(),
      onRefreshTags: vi.fn(),
      onRemoveImage: vi.fn(),
      onRetryDishCategories: vi.fn(),
      onRetryImage: vi.fn(),
      onRetryTags: vi.fn(),
      onSubmit: vi.fn(),
      onTagToggle: vi.fn(),
      perCapita: '',
      ratings: {},
      selectedDishCategoryIds: [],
      selectedTagIds: [],
      store: undefined,
      submitStatus: 'idle',
      submitting: false,
      tagOptions: [],
      tagsStatus: 'success',
      voucherStatus: 'none',
    }),
  );
}

describe('PublishMainFormStep', () => {
  it('renders a store selection action before a store is selected', () => {
    const html = renderMainFormStep();

    expect(html).toContain(copy.mainForm.storeEmptyTitle);
    expect(html).toContain(copy.mainForm.storeSelectAction);
  });
});
