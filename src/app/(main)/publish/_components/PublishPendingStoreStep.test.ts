import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import type { PublishStoreKind } from '../publish-review-state';
import { PublishPendingStoreStep } from './PublishPendingStoreStep';

vi.mock('antd-mobile', () => ({
  NavBar: ({ children }: { children: ReactNode }) => createElement('header', null, children),
  Picker: ({ visible, title }: { visible: boolean; title?: string }) => {
    if (!visible) {
      return null;
    }
    return createElement('div', { 'data-testid': 'mock-picker', 'data-title': title });
  },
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

function renderPendingStoreStep(storeKind?: PublishStoreKind) {
  return renderToStaticMarkup(
    createElement(PublishPendingStoreStep, {
      draft: {
        address: '',
        categories: [],
        locationNote: '',
        name: '',
        storeKind,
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

  it('renders styled trigger button and no native select for campus stores', () => {
    const html = renderPendingStoreStep(1); // 1 = Canteen Stall (campus store type)

    // Verify native select element is absent
    expect(html).not.toContain('<select');
    expect(html).not.toContain('</select>');

    // Verify trigger button with loading placeholder label exists
    expect(html).toContain('button');
    expect(html).toContain(pendingCopy.universityLoadingPlaceholder);
  });
});
