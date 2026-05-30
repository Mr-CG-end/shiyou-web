import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PublishImageGrid } from './PublishImageGrid';

vi.mock('antd-mobile', () => ({
  ImageViewer: {
    Multi: {
      show: vi.fn(),
    },
  },
}));

describe('PublishImageGrid', () => {
  it('renders uploaded review images as previewable controls', () => {
    const html = renderToStaticMarkup(
      createElement(PublishImageGrid, {
        images: [
          {
            id: 'image-1',
            url: '/assets/mock/mobile-home/food/food-tomato-beef-rice.webp',
            status: 'uploaded',
          },
        ],
        onAdd: vi.fn(),
        onRemove: vi.fn(),
        onRetry: vi.fn(),
      }),
    );

    expect(html).toContain(appCopy.publishReviewPage.mainForm.imagePreviewLabel);
    expect(html).toContain(appCopy.publishReviewPage.mainForm.imageDeleteLabel);
  });
});
