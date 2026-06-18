import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BottomActionBar } from './BottomActionBar';

describe('BottomActionBar', () => {
  it('disables the like button while a review vote is pending', () => {
    const html = renderToStaticMarkup(
      createElement(BottomActionBar, {
        interactionState: 'none',
        likeDisabled: true,
        metrics: { likes: 12, commentsCount: 3 },
        onComment: vi.fn(),
        onLike: vi.fn(),
      }),
    );

    expect(html).toContain('disabled=""');
  });
});
