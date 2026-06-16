import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PublishMainFormStep } from './PublishMainFormStep';
import type { PublishMainFormStepProps } from './PublishMainFormStep';

vi.mock('antd-mobile', () => ({
  ImageViewer: {
    Multi: {
      show: vi.fn(),
    },
  },
  NavBar: ({ children }: { children: ReactNode }) => createElement('header', null, children),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    back: vi.fn(),
  }),
}));

const formCopy = appCopy.publishReviewPage.mainForm;

function renderMainForm(overrides: Partial<PublishMainFormStepProps> = {}) {
  const props: PublishMainFormStepProps = {
    content: '',
    dishCategoriesStatus: 'loading',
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
    submitting: false,
    tagOptions: [],
    tagsStatus: 'loading',
    voucherStatus: 'none',
    ...overrides,
  };

  return renderToStaticMarkup(createElement(PublishMainFormStep, props));
}

describe('PublishMainFormStep', () => {
  it('shows store-required labels instead of permanent loading states before a store is selected', () => {
    const html = renderMainForm();

    expect(html).toContain(formCopy.tagsNeedStoreLabel);
    expect(html).toContain(formCopy.categoryNeedStoreLabel);
    expect(html).not.toContain(formCopy.tagsLoadingLabel);
    expect(html).not.toContain(formCopy.categoryLoadingLabel);
  });
});
