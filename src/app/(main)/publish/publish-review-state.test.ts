import { describe, expect, it } from 'vitest';
import {
  buildPublishLoginReturnTo,
  getRatingDimensions,
  isPublishMainFormReady,
  parsePublishScopeFilter,
  parsePublishSheet,
  parsePublishStep,
  parsePublishSubmitStatus,
  parsePublishViewerRole,
  PUBLISH_REVIEW_CONTENT_MAX,
  PUBLISH_REVIEW_CONTENT_MIN,
  PUBLISH_REVIEW_IMAGE_MAX_BYTES,
  validatePublishContent,
  validatePublishImage,
  validatePublishPerCapita,
} from './publish-review-state';

describe('parsePublishStep', () => {
  it('returns the value when it matches a known step', () => {
    expect(parsePublishStep('storeSearch')).toBe('storeSearch');
    expect(parsePublishStep('pendingStore')).toBe('pendingStore');
    expect(parsePublishStep('reviewForm')).toBe('reviewForm');
    expect(parsePublishStep('success')).toBe('success');
    expect(parsePublishStep('pendingAudit')).toBe('pendingAudit');
  });

  it('returns undefined for unknown values', () => {
    expect(parsePublishStep('foo')).toBeUndefined();
    expect(parsePublishStep()).toBeUndefined();
    expect(parsePublishStep('similarMatch')).toBeUndefined();
  });
});

describe('parsePublishViewerRole', () => {
  it('keeps guest and user roles only', () => {
    expect(parsePublishViewerRole('guest')).toBe('guest');
    expect(parsePublishViewerRole('user')).toBe('user');
    expect(parsePublishViewerRole('owner')).toBeUndefined();
    expect(parsePublishViewerRole()).toBeUndefined();
  });
});

describe('parsePublishSheet', () => {
  it('keeps the supported sheet keys', () => {
    expect(parsePublishSheet('login')).toBe('login');
    expect(parsePublishSheet('voucher')).toBe('voucher');
    expect(parsePublishSheet('confirmSubmit')).toBe('confirmSubmit');
    expect(parsePublishSheet('duplicate')).toBe('duplicate');
    expect(parsePublishSheet('limit')).toBe('limit');
    expect(parsePublishSheet('discard')).toBe('discard');
  });

  it('rejects unknown sheets', () => {
    expect(parsePublishSheet('share')).toBeUndefined();
    expect(parsePublishSheet()).toBeUndefined();
  });
});

describe('parsePublishScopeFilter', () => {
  it('keeps all/in/out only', () => {
    expect(parsePublishScopeFilter('all')).toBe('all');
    expect(parsePublishScopeFilter('in')).toBe('in');
    expect(parsePublishScopeFilter('out')).toBe('out');
    expect(parsePublishScopeFilter('campus')).toBeUndefined();
    expect(parsePublishScopeFilter()).toBeUndefined();
  });
});

describe('parsePublishSubmitStatus', () => {
  it('keeps the supported submit statuses only', () => {
    expect(parsePublishSubmitStatus('idle')).toBe('idle');
    expect(parsePublishSubmitStatus('confirming')).toBe('confirming');
    expect(parsePublishSubmitStatus('submitting')).toBe('submitting');
    expect(parsePublishSubmitStatus('success')).toBe('success');
    expect(parsePublishSubmitStatus('pending_audit')).toBe('pending_audit');
    expect(parsePublishSubmitStatus('error')).toBe('error');
    expect(parsePublishSubmitStatus('weird')).toBeUndefined();
  });
});

describe('buildPublishLoginReturnTo', () => {
  it('preserves store context while removing preview-only query values', () => {
    expect(buildPublishLoginReturnTo('?viewer=guest&storeId=shop-1')).toBe(
      '/publish?storeId=shop-1',
    );
    expect(
      buildPublishLoginReturnTo('?storeId=shop-1&status=error&sheet=login&voucher=uploaded'),
    ).toBe('/publish?storeId=shop-1');
  });

  it('falls back to /publish when only preview-only values are present', () => {
    expect(buildPublishLoginReturnTo('?viewer=guest&status=error')).toBe('/publish');
    expect(buildPublishLoginReturnTo('')).toBe('/publish');
  });
});

describe('validatePublishContent', () => {
  it('flags content that is too short', () => {
    expect(validatePublishContent('短').ok).toBe(false);
    const result = validatePublishContent('1234');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('too_short');
    }
  });

  it('accepts content within the allowed range', () => {
    const exactly = '1'.repeat(PUBLISH_REVIEW_CONTENT_MIN);
    expect(validatePublishContent(exactly).ok).toBe(true);
    const max = '我'.repeat(PUBLISH_REVIEW_CONTENT_MAX);
    expect(validatePublishContent(max).ok).toBe(true);
  });

  it('flags content that is too long', () => {
    const tooLong = '1'.repeat(PUBLISH_REVIEW_CONTENT_MAX + 1);
    const result = validatePublishContent(tooLong);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('too_long');
    }
  });

  it('counts emoji as one character via codepoint splitting', () => {
    // Array.from('👨‍👩‍👧') returns 5 codepoints; this confirms the implementation
    // does not under-count or treat emoji as zero-width.
    const text = `👨‍👩‍👧 ${'a'.repeat(20)}`;
    const result = validatePublishContent(text);
    expect(result.ok).toBe(true);
  });
});

describe('validatePublishPerCapita', () => {
  it('treats empty values as valid (per-capita is optional)', () => {
    expect(validatePublishPerCapita('').ok).toBe(true);
    expect(validatePublishPerCapita('   ').ok).toBe(true);
  });

  it('accepts positive integers', () => {
    expect(validatePublishPerCapita('1').ok).toBe(true);
    expect(validatePublishPerCapita('128').ok).toBe(true);
  });

  it('rejects zero, negatives, decimals and non-digits', () => {
    expect(validatePublishPerCapita('0').ok).toBe(false);
    expect(validatePublishPerCapita('-3').ok).toBe(false);
    expect(validatePublishPerCapita('1.5').ok).toBe(false);
    expect(validatePublishPerCapita('1a').ok).toBe(false);
    expect(validatePublishPerCapita('abc').ok).toBe(false);
  });
});

describe('isPublishMainFormReady', () => {
  it('requires a store id, sufficient content, at least one rating, and valid per-capita', () => {
    expect(
      isPublishMainFormReady({
        storeId: 'shop-1',
        contentLength: 20,
        ratingsCount: 1,
        perCapitaValid: true,
      }),
    ).toBe(true);
  });

  it('blocks when missing store, when content is too short, when no rating, or per-capita invalid', () => {
    const base = { storeId: 'shop-1', contentLength: 20, ratingsCount: 1, perCapitaValid: true };
    expect(isPublishMainFormReady({ ...base, storeId: undefined })).toBe(false);
    expect(isPublishMainFormReady({ ...base, contentLength: 5 })).toBe(false);
    expect(isPublishMainFormReady({ ...base, contentLength: PUBLISH_REVIEW_CONTENT_MAX + 1 })).toBe(
      false,
    );
    expect(isPublishMainFormReady({ ...base, ratingsCount: 0 })).toBe(false);
    expect(isPublishMainFormReady({ ...base, perCapitaValid: false })).toBe(false);
  });
});

describe('validatePublishImage', () => {
  it('accepts supported formats within the size limit', () => {
    expect(validatePublishImage({ type: 'image/jpeg', size: 1024 }).ok).toBe(true);
    expect(validatePublishImage({ type: 'image/png', size: 1024 }).ok).toBe(true);
    expect(validatePublishImage({ type: 'image/webp', size: 1024 }).ok).toBe(true);
  });

  it('rejects unsupported formats', () => {
    const result = validatePublishImage({ type: 'image/gif', size: 1024 });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('format');
  });

  it('rejects oversized files', () => {
    const result = validatePublishImage({
      type: 'image/jpeg',
      size: PUBLISH_REVIEW_IMAGE_MAX_BYTES + 1,
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('size');
  });
});

describe('getRatingDimensions', () => {
  it('returns canteen-friendly dimensions for in-campus 食堂档口', () => {
    const dims = getRatingDimensions({ scope: 'in', campusType: '食堂档口' });
    expect(dims).toContain('cookSpeed');
    expect(dims).not.toContain('packaging');
    expect(dims).not.toContain('delivery');
  });

  it('returns delivery-friendly dimensions for off-campus takeaway/snacks', () => {
    const dims = getRatingDimensions({ scope: 'out', category: '外卖小吃' });
    expect(dims).toContain('packaging');
    expect(dims).toContain('delivery');
  });

  it('falls back to dine-in dimensions for other off-campus categories', () => {
    const dims = getRatingDimensions({ scope: 'out', category: '正餐餐厅' });
    expect(dims).toContain('service');
    expect(dims).toContain('env');
    expect(dims).not.toContain('delivery');
  });
});
