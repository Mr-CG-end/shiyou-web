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
    hasVoucherAsset: false,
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

  it('shows rating completion and a precise disabled hint when only part of the required ratings are filled', () => {
    const html = renderMainForm({
      content: '这家店整体体验不错',
      ratings: { taste: 4.5 },
      store: {
        address: '东区食堂二楼',
        id: '1',
        isPending: false,
        name: '热涛食堂二楼',
        rating: 4.6,
        reviewCount: 12,
        tagsShopType: 1,
      },
    });

    expect(html).toContain(formCopy.ratingProgressTemplate(1, 4));
    expect(html).toContain(
      appCopy.publishReviewPage.submitBar.disabledHintTemplate([
        appCopy.publishReviewPage.submitBar.missingRating,
      ]),
    );
  });

  it('blocks publishing until a failed review image is retried or removed', () => {
    const html = renderMainForm({
      content: '这家店整体体验不错',
      images: [{ id: 'image-1', status: 'failed', url: 'blob:failed-image' }],
      ratings: { env: 4, service: 4, taste: 4, value: 4 },
      store: {
        address: '东区食堂二楼',
        id: '1',
        isPending: false,
        name: '热涛食堂二楼',
        rating: 4.6,
        reviewCount: 12,
        tagsShopType: 1,
      },
    });

    expect(html).toContain(appCopy.publishReviewPage.submitBar.resolveFailedImages);
    expect(html).toContain('disabled=""');
  });

  it('blocks publishing when an uploaded voucher has no backend asset', () => {
    const html = renderMainForm({
      content: '这家店整体体验不错',
      ratings: { env: 4, service: 4, taste: 4, value: 4 },
      store: {
        address: '东区食堂二楼',
        id: '1',
        isPending: false,
        name: '热涛食堂二楼',
        rating: 4.6,
        reviewCount: 12,
        tagsShopType: 1,
      },
      voucherStatus: 'uploaded',
    });

    expect(html).toContain(appCopy.publishReviewPage.submitBar.resolveVoucherUpload);
    expect(html).toContain('disabled=""');
  });
});
