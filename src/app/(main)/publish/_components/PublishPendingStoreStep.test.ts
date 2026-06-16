import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PublishPendingStoreStep } from './PublishPendingStoreStep';

vi.mock('antd-mobile', () => ({
  NavBar: ({ children }: { children: ReactNode }) => createElement('header', null, children),
}));

vi.mock('@/libs/api/publish-review', () => ({
  getSchools: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    back: vi.fn(),
  }),
}));

const pendingCopy = appCopy.publishReviewPage.pendingStore;

function renderPendingStoreStep() {
  return renderToStaticMarkup(
    createElement(PublishPendingStoreStep, {
      draft: {
        address: '',
        categories: [],
        locationNote: '',
        name: '',
      },
      onBack: vi.fn(),
      onChange: vi.fn(),
      onOpenLocationPicker: vi.fn(),
      onSubmit: vi.fn(),
    }),
  );
}

function extractField(html: string, from: string, to: string) {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start);
  return html.slice(start, end);
}

describe('PublishPendingStoreStep', () => {
  it('does not wrap button groups in labels', () => {
    const html = renderPendingStoreStep();
    const storeKindField = extractField(html, pendingCopy.storeKindLabel, pendingCopy.nameLabel);
    const categoryField = extractField(
      html,
      pendingCopy.categoryLabel,
      pendingCopy.locationCardLabel,
    );

    expect(storeKindField).not.toContain('</label>');
    expect(categoryField).not.toContain('</label>');
  });
});
