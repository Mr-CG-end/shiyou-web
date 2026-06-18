import { describe, expect, it } from 'vitest';
import {
  resolveInitialPublishStep,
  shouldResetPendingStoreDraftOnEntry,
} from './publish-review-state';

describe('resolveInitialPublishStep', () => {
  it('defaults /publish to the review form so store picking starts from the form action', () => {
    expect(resolveInitialPublishStep()).toBe('reviewForm');
  });

  it('keeps an explicit step query for preview and nested flow returns', () => {
    expect(resolveInitialPublishStep('storeSearch')).toBe('storeSearch');
    expect(resolveInitialPublishStep('pendingStore')).toBe('pendingStore');
  });

  it('resets stale pending-store state only on a fresh default form entry', () => {
    expect(shouldResetPendingStoreDraftOnEntry('reviewForm')).toBe(true);
    expect(shouldResetPendingStoreDraftOnEntry('pendingStore')).toBe(false);
  });
});
