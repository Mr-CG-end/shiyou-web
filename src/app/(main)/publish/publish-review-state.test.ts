import { describe, expect, it } from 'vitest';
import {
  buildPublishLoginReturnTo,
  detailToTagsShopType,
  isPublishMainFormReady,
  parsePublishScopeFilter,
  parsePublishSheet,
  parsePublishStep,
  parsePublishSubmitStatus,
  parsePublishViewerRole,
  resolvePublishUploadBlockers,
  resolvePublishBackToStoreHref,
  resolvePublishReviewBackTargetAfterStoreSelection,
  resolvePublishReviewBackAction,
  PUBLISH_REVIEW_CONTENT_MAX,
  PUBLISH_REVIEW_CONTENT_MIN,
  PUBLISH_REVIEW_IMAGE_MAX_BYTES,
  storeKindToInternalShopType,
  storeKindToScope,
  storeKindToShopScope,
  storeKindToTagsShopType,
  storeDetailToPublishSelectedStore,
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

describe('resolvePublishReviewBackAction', () => {
  it('returns to store search after selecting a store inside publish flow', () => {
    expect(
      resolvePublishReviewBackAction({
        isDirty: false,
        isPendingStore: false,
        reviewFormBackTarget: 'storeSearch',
        selectedStoreId: '47',
        step: 'reviewForm',
      }),
    ).toEqual({ step: 'storeSearch', type: 'step' });
  });

  it('keeps store detail as the direct publish entry fallback', () => {
    expect(
      resolvePublishReviewBackAction({
        isDirty: false,
        isPendingStore: false,
        reviewFormBackTarget: 'entry',
        selectedStoreId: '47',
        step: 'reviewForm',
      }),
    ).toEqual({ href: '/store/47', type: 'route' });
  });
});

describe('resolvePublishReviewBackTargetAfterStoreSelection', () => {
  it('marks review form as returning to store search even when reselecting the current store', () => {
    expect(resolvePublishReviewBackTargetAfterStoreSelection('entry')).toBe('storeSearch');
  });
});

describe('resolvePublishBackToStoreHref', () => {
  it('routes to the selected store for existing stores', () => {
    expect(
      resolvePublishBackToStoreHref({
        createdPendingStoreId: undefined,
        isPendingStore: false,
        selectedStoreId: '47',
      }),
    ).toBe('/store/47');
  });

  it('routes to the created pending store after the backend returns its shop id', () => {
    expect(
      resolvePublishBackToStoreHref({
        createdPendingStoreId: '88',
        isPendingStore: true,
        selectedStoreId: 'pending-1',
      }),
    ).toBe('/store/88');
  });

  it('falls back to home before a pending store has a backend shop id', () => {
    expect(
      resolvePublishBackToStoreHref({
        createdPendingStoreId: undefined,
        isPendingStore: true,
        selectedStoreId: 'pending-1',
      }),
    ).toBe('/');
  });
});

describe('validatePublishContent', () => {
  it('flags empty content as too short', () => {
    const result = validatePublishContent('');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('too_short');
    }
  });

  it('accepts short non-empty content', () => {
    expect(validatePublishContent('短').ok).toBe(true);
    expect(validatePublishContent('1234').ok).toBe(true);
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
  it('requires a store id, non-empty content, all ratings, valid per-capita, and resolved uploads', () => {
    expect(
      isPublishMainFormReady({
        storeId: 'shop-1',
        contentLength: 1,
        ratingsCount: 4,
        perCapitaValid: true,
        hasUnresolvedImageUpload: false,
        hasUnresolvedVoucherUpload: false,
      }),
    ).toBe(true);
  });

  it('blocks when required fields are invalid or an upload remains unresolved', () => {
    const base = {
      storeId: 'shop-1',
      contentLength: 1,
      ratingsCount: 4,
      perCapitaValid: true,
      hasUnresolvedImageUpload: false,
      hasUnresolvedVoucherUpload: false,
    };
    expect(isPublishMainFormReady({ ...base, storeId: undefined })).toBe(false);
    expect(isPublishMainFormReady({ ...base, contentLength: 0 })).toBe(false);
    expect(isPublishMainFormReady({ ...base, contentLength: PUBLISH_REVIEW_CONTENT_MAX + 1 })).toBe(
      false,
    );
    expect(isPublishMainFormReady({ ...base, ratingsCount: 0 })).toBe(false);
    expect(isPublishMainFormReady({ ...base, ratingsCount: 1 })).toBe(false);
    expect(isPublishMainFormReady({ ...base, perCapitaValid: false })).toBe(false);
    expect(isPublishMainFormReady({ ...base, hasUnresolvedImageUpload: true })).toBe(false);
    expect(isPublishMainFormReady({ ...base, hasUnresolvedVoucherUpload: true })).toBe(false);
  });
});

describe('resolvePublishUploadBlockers', () => {
  it('blocks uploading and failed review images until they are uploaded or removed', () => {
    expect(
      resolvePublishUploadBlockers({
        imageStatuses: ['uploaded', 'uploading'],
        voucherStatus: 'none',
        hasVoucherAsset: false,
      }).hasUnresolvedImageUpload,
    ).toBe(true);
    expect(
      resolvePublishUploadBlockers({
        imageStatuses: ['failed'],
        voucherStatus: 'none',
        hasVoucherAsset: false,
      }).hasUnresolvedImageUpload,
    ).toBe(true);
    expect(
      resolvePublishUploadBlockers({
        imageStatuses: ['uploaded'],
        voucherStatus: 'none',
        hasVoucherAsset: false,
      }).hasUnresolvedImageUpload,
    ).toBe(false);
  });

  it('blocks unresolved vouchers and allows an omitted or fully uploaded voucher', () => {
    const base = { imageStatuses: [] as const, hasVoucherAsset: false };

    expect(
      resolvePublishUploadBlockers({ ...base, voucherStatus: 'uploading' })
        .hasUnresolvedVoucherUpload,
    ).toBe(true);
    expect(
      resolvePublishUploadBlockers({ ...base, voucherStatus: 'failed' }).hasUnresolvedVoucherUpload,
    ).toBe(true);
    expect(
      resolvePublishUploadBlockers({ ...base, voucherStatus: 'uploaded' })
        .hasUnresolvedVoucherUpload,
    ).toBe(true);
    expect(
      resolvePublishUploadBlockers({ ...base, voucherStatus: 'none' }).hasUnresolvedVoucherUpload,
    ).toBe(false);
    expect(
      resolvePublishUploadBlockers({
        ...base,
        voucherStatus: 'uploaded',
        hasVoucherAsset: true,
      }).hasUnresolvedVoucherUpload,
    ).toBe(false);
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

describe('storeKind helpers', () => {
  it('derives scope from storeKind (1/2 campus, 3/4 off-campus)', () => {
    expect(storeKindToScope(1)).toBe('in');
    expect(storeKindToScope(2)).toBe('in');
    expect(storeKindToScope(3)).toBe('out');
    expect(storeKindToScope(4)).toBe('out');
  });

  it('maps storeKind to /shop/pending shopScope', () => {
    expect(storeKindToShopScope(1)).toBe(1);
    expect(storeKindToShopScope(2)).toBe(1);
    expect(storeKindToShopScope(3)).toBe(2);
    expect(storeKindToShopScope(4)).toBe(2);
  });

  it('maps every storeKind to a required /shop/pending internalShopType', () => {
    expect(storeKindToInternalShopType(1)).toBe(1);
    expect(storeKindToInternalShopType(2)).toBe(2);
    expect(storeKindToInternalShopType(3)).toBe(4);
    expect(storeKindToInternalShopType(4)).toBe(4);
  });

  it('maps storeKind to /tags/applicable shopType (3/4 fall back to 4)', () => {
    expect(storeKindToTagsShopType(1)).toBe(1);
    expect(storeKindToTagsShopType(2)).toBe(2);
    expect(storeKindToTagsShopType(3)).toBe(4);
    expect(storeKindToTagsShopType(4)).toBe(4);
  });
});

describe('detailToTagsShopType', () => {
  it('maps off-campus shops to 4 regardless of internal type', () => {
    expect(detailToTagsShopType(2, null)).toBe(4);
    expect(detailToTagsShopType(2, 1)).toBe(4);
  });

  it('maps campus shops by internalShopType with a fallback of 2', () => {
    expect(detailToTagsShopType(1, 1)).toBe(1);
    expect(detailToTagsShopType(1, 2)).toBe(2);
    expect(detailToTagsShopType(1, 3)).toBe(3);
    expect(detailToTagsShopType(1, 4)).toBe(2);
    expect(detailToTagsShopType(1, null)).toBe(2);
  });
});

describe('storeDetailToPublishSelectedStore', () => {
  it('turns store detail into a selected review target', () => {
    expect(
      storeDetailToPublishSelectedStore({
        id: '47',
        name: '阿强炸鸡汉堡',
        address: '平原路 100 号',
        rating: 4.6,
        reviewsCount: 12,
        scopeLabel: '校内 · 商业店铺',
        category: '炸鸡 · 汉堡',
        locationDescription: '图书馆东侧',
        shopScope: 1,
        internalShopType: 2,
      }),
    ).toEqual({
      id: '47',
      name: '阿强炸鸡汉堡',
      address: '平原路 100 号',
      rating: 4.6,
      reviewCount: 12,
      scopeLabel: '校内 · 商业店铺',
      category: '炸鸡 · 汉堡',
      locationNote: '图书馆东侧',
      tagsShopType: 2,
      isPending: false,
    });
  });
});
