'use client';

import { Dialog, Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { PUBLISH_REVIEW_SAMPLE_IMAGES } from '@/content/mock/publish-review';
import type { PublishExistingStore } from '@/content/mock/publish-review';
import { GuestLoginSheet } from '../../_components/GuestLoginSheet';
import {
  readPublishPendingStoreDraft,
  savePublishPendingStoreDraft,
} from '../publish-location-state';
import type { PublishPendingStoreDraft } from '../publish-location-state';
import {
  buildPublishLoginReturnTo,
  PUBLISH_REVIEW_TAG_MAX,
  validatePublishContent,
  validatePublishPerCapita,
} from '../publish-review-state';
import type {
  PublishRatingDimension,
  PublishScopeFilter,
  PublishSheet,
  PublishStep,
  PublishSubmitStatus,
  PublishViewerRole,
  PublishVoucherStatus,
} from '../publish-review-state';
import { PublishConfirmDialog } from './PublishConfirmDialog';
import { PublishDuplicateDialog } from './PublishDuplicateDialog';
import type { PublishReviewImageItem } from './PublishImageGrid';
import { PublishLimitDialog } from './PublishLimitDialog';
import { PublishMainFormStep } from './PublishMainFormStep';
import type { PublishRatingsState } from './PublishMainFormStep';
import { PublishPendingAuditScreen } from './PublishPendingAuditScreen';
import { PublishPendingStoreStep } from './PublishPendingStoreStep';
import { PublishStoreSearchStep } from './PublishStoreSearchStep';
import { PublishSuccessScreen } from './PublishSuccessScreen';
import { PublishVoucherSheet } from './PublishVoucherSheet';

const copy = appCopy.publishReviewPage;

type PublishReviewClientProps = {
  initialStep: PublishStep;
  initialStore: PublishExistingStore | undefined;
  initialSheet: PublishSheet | undefined;
  initialScope: PublishScopeFilter;
  initialSubmitStatus: PublishSubmitStatus;
  previewVoucherUploaded: boolean;
  viewerRole: PublishViewerRole;
};

const EMPTY_PENDING_DRAFT: PublishPendingStoreDraft = {
  name: '',
  scope: 'in',
  university: undefined,
  campusType: undefined,
  category: '',
  address: '',
  locationDescription: '',
};

const SUBMIT_DELAY_MS = 800;
const MOCK_PUBLISHED_REVIEW_ID = 'review-retao';

function resolvePublishLoginReturnTo(): string {
  if (typeof window === 'undefined') {
    return '/publish';
  }

  return buildPublishLoginReturnTo(window.location.search);
}

export function PublishReviewClient({
  initialStep,
  initialStore,
  initialSheet,
  initialScope,
  initialSubmitStatus,
  previewVoucherUploaded,
  viewerRole,
}: PublishReviewClientProps) {
  const router = useRouter();

  // 步骤与表单状态都集中在这里，便于在「更换店铺」「返回修改」等动作上正确回退到之前的草稿。
  const [step, setStep] = useState<PublishStep>(initialStep);
  const [sheet, setSheet] = useState<PublishSheet | undefined>(
    viewerRole === 'guest' ? 'login' : initialSheet,
  );
  const [submitStatus, setSubmitStatus] = useState<PublishSubmitStatus>(initialSubmitStatus);
  const [selectedStore, setSelectedStore] = useState<PublishExistingStore | undefined>(
    initialStore,
  );
  const [pendingDraft, setPendingDraft] = useState<PublishPendingStoreDraft>(EMPTY_PENDING_DRAFT);
  // 若服务端命中已有店铺，进入主表单时不算 pendingStore；走"创建待确认店铺"分支提交后才标 true。
  const [isPendingStore, setIsPendingStore] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [scope, setScope] = useState<PublishScopeFilter>(initialScope);

  const [content, setContent] = useState('');
  const [ratings, setRatings] = useState<PublishRatingsState>({});
  const [images, setImages] = useState<PublishReviewImageItem[]>([]);
  const [voucherStatus, setVoucherStatus] = useState<PublishVoucherStatus>(
    previewVoucherUploaded ? 'uploaded' : 'none',
  );
  const [voucherThumbUrl, setVoucherThumbUrl] = useState<string | undefined>(
    previewVoucherUploaded
      ? '/assets/illustrations/publish-review/receipt-redacted-sample.webp'
      : undefined,
  );
  const [tags, setTags] = useState<string[]>([]);
  const [category, setCategory] = useState<string | undefined>();
  const [perCapita, setPerCapita] = useState('');

  const submitReturnTo = '/publish';

  const submittingTimer = useRef<number | null>(null);
  const sampleImageCursor = useRef(0);
  const idSeed = useId();
  const idCounter = useRef(0);

  useEffect(
    () => () => {
      if (submittingTimer.current !== null) {
        window.clearTimeout(submittingTimer.current);
      }
    },
    [],
  );

  // 服务端意图变化时，对齐当前步骤；客户端推进过的步骤只在 URL 显式回退时被覆盖。
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  useEffect(() => {
    if (typeof window === 'undefined' || step !== 'pendingStore') {
      return;
    }
    const storedDraft = readPublishPendingStoreDraft(window.sessionStorage);
    if (storedDraft) {
      setPendingDraft(storedDraft);
    }
  }, [step]);

  const closeSheet = () => {
    setSheet(undefined);
  };

  const handleBackOrDiscard = () => {
    const dirty =
      content.length > 0 ||
      images.length > 0 ||
      tags.length > 0 ||
      Object.values(ratings).some((v) => typeof v === 'number') ||
      voucherStatus === 'uploaded';
    if (step === 'reviewForm' && dirty) {
      // Dialog.confirm 返回 Promise<boolean>；这里用 onConfirm 回调驱动，主动忽略 Promise。
      void Dialog.confirm({
        title: copy.discardConfirm.title,
        content: copy.discardConfirm.description,
        confirmText: copy.discardConfirm.confirmAction,
        cancelText: copy.discardConfirm.cancelAction,
        onConfirm: () => {
          if (selectedStore?.id) {
            router.replace(`/store/${selectedStore.id}`);
          } else {
            router.replace('/');
          }
        },
      });
      return;
    }
    if (step === 'pendingStore') {
      setStep('storeSearch');
      return;
    }
    if (step === 'storeSearch') {
      if (selectedStore?.id) {
        router.replace(`/store/${selectedStore.id}`);
      } else {
        router.replace('/');
      }
      return;
    }
    router.back();
  };

  const handleSelectStore = (store: PublishExistingStore) => {
    if (viewerRole === 'guest') {
      setSheet('login');
      return;
    }
    setSelectedStore(store);
    setIsPendingStore(false);
    setStep('reviewForm');
  };

  const handleCreatePending = () => {
    if (viewerRole === 'guest') {
      setSheet('login');
      return;
    }
    setStep('pendingStore');
  };

  const handlePendingDraftChange = (draft: PublishPendingStoreDraft) => {
    setPendingDraft(draft);
  };

  const handlePendingSubmit = (draft: PublishPendingStoreDraft) => {
    setPendingDraft(draft);
    // 走「创建待确认店铺」分支：把刚提交的草稿当作即将创建的店铺关联到主表单。
    const inferredScopeLabel =
      draft.scope === 'in'
        ? copy.pendingStore.inferredCampusScopeTemplate(
            draft.campusType ?? copy.pendingStore.inferredCampusScopeFallback,
          )
        : copy.pendingStore.inferredOffCampusScopeTemplate(
            draft.category || copy.pendingStore.inferredOffCampusScopeFallback,
          );
    const stub: PublishExistingStore = {
      id: `pending-${Date.now()}`,
      name: draft.name,
      category: draft.category,
      scope: draft.scope,
      scopeLabel: inferredScopeLabel,
      university: draft.university,
      campusType: draft.campusType,
      address: draft.address,
      latitude: draft.latitude,
      locationDescription: draft.locationDescription,
      longitude: draft.longitude,
      distanceMeters: 0,
      pricePerPerson: 0,
      rating: 0,
      verified: false,
      thumbnailUrl: '/assets/mock/mobile-home/stores/store-canteen-interior.webp',
    };
    setSelectedStore(stub);
    setIsPendingStore(true);
    setStep('reviewForm');
  };

  const handleChangeStore = () => {
    setSelectedStore(undefined);
    setIsPendingStore(false);
    setStep('storeSearch');
  };

  const handleOpenLocationPicker = (draft: PublishPendingStoreDraft) => {
    setPendingDraft(draft);
    if (typeof window !== 'undefined') {
      savePublishPendingStoreDraft(window.sessionStorage, draft);
    }
    router.push('/publish/location');
  };

  const handleContentChange = (value: string) => {
    setContent(value);
  };

  const handleRatingChange = (dim: PublishRatingDimension, value: number | undefined) => {
    setRatings((prev) => {
      if (value === undefined) {
        // 不用 dynamic delete：解构出当前 dim，把剩余属性收集成 next。
        const { [dim]: _omitted, ...rest } = prev;
        return rest as PublishRatingsState;
      }
      return { ...prev, [dim]: value };
    });
  };

  const handleAddImage = () => {
    // mock 用预设图轮询；真实实现接入文件选择 + 上传服务。
    const url =
      PUBLISH_REVIEW_SAMPLE_IMAGES[sampleImageCursor.current % PUBLISH_REVIEW_SAMPLE_IMAGES.length];
    sampleImageCursor.current += 1;
    if (!url) {
      return;
    }
    idCounter.current += 1;
    const id = `${idSeed}-img-${idCounter.current}`;
    setImages((prev) => [...prev, { id, url, status: 'uploading' }]);
    // 模拟 600ms 后上传成功；不影响表单其他字段。
    window.setTimeout(() => {
      setImages((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'uploaded' } : item)),
      );
    }, 600);
  };

  const handleRetryImage = (id: string) => {
    setImages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'uploading' } : item)),
    );
    window.setTimeout(() => {
      setImages((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'uploaded' } : item)),
      );
    }, 600);
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  const handleVoucherUpload = () => {
    setVoucherStatus('uploading');
    window.setTimeout(() => {
      setVoucherStatus('uploaded');
      setVoucherThumbUrl('/assets/illustrations/publish-review/receipt-redacted-sample.webp');
    }, 600);
  };

  const handleVoucherRetry = () => {
    handleVoucherUpload();
  };

  const handleVoucherRemove = () => {
    setVoucherStatus('none');
    setVoucherThumbUrl(undefined);
  };

  const handleVoucherSkip = () => {
    setVoucherStatus('none');
    setVoucherThumbUrl(undefined);
    setSheet(undefined);
  };

  const handleTagToggle = (tag: string) => {
    setTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((t) => t !== tag);
      }
      if (prev.length >= PUBLISH_REVIEW_TAG_MAX) {
        Toast.show({ icon: 'fail', content: copy.mainForm.tagLimitToast });
        return prev;
      }
      return [...prev, tag];
    });
  };

  const handleCategoryChange = (next: string | undefined) => {
    setCategory(next);
  };

  const handlePerCapitaChange = (value: string) => {
    setPerCapita(value);
  };

  const handleOpenConfirm = () => {
    if (!selectedStore) {
      Toast.show({ icon: 'fail', content: copy.errors.noStoreSelected });
      return;
    }
    const c = validatePublishContent(content);
    if (!c.ok) {
      Toast.show({ icon: 'fail', content: copy.errors.contentTooShort });
      return;
    }
    if (Object.keys(ratings).length === 0) {
      Toast.show({ icon: 'fail', content: copy.errors.ratingRequired });
      return;
    }
    if (!validatePublishPerCapita(perCapita).ok) {
      Toast.show({ icon: 'fail', content: copy.mainForm.perCapitaInvalid });
      return;
    }
    setSubmitStatus('confirming');
    setSheet('confirmSubmit');
  };

  const handleConfirmSubmit = () => {
    setSheet(undefined);
    setSubmitStatus('submitting');
    submittingTimer.current = window.setTimeout(() => {
      // 如果 URL query 显式含有 status=error，模拟进入提交错误态
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('status') === 'error') {
        setSubmitStatus('error');
        return;
      }
      // mock：默认进入成功流程；可通过 ?status=pending_audit 预览待审核态。
      setSubmitStatus('success');
      setStep('success');
    }, SUBMIT_DELAY_MS);
  };

  const handleCancelConfirm = () => {
    setSubmitStatus('idle');
    setSheet(undefined);
  };

  const handleViewReview = () => {
    // mock 阶段路由到 mock 评价详情页，以闭合“查看评价”跳转体验
    router.replace(`/review/${MOCK_PUBLISHED_REVIEW_ID}`);
  };

  const handleBackToStore = () => {
    if (!selectedStore) {
      router.replace('/');
      return;
    }
    router.replace(`/store/${selectedStore.id}`);
  };

  const handleGuestLoginConfirm = () => {
    router.push(`/login?redirect=${encodeURIComponent(resolvePublishLoginReturnTo())}`);
  };

  const isSubmitting = submitStatus === 'submitting';
  const ratingValues = Object.values(ratings).filter((v): v is number => typeof v === 'number');
  const averageRating =
    ratingValues.length > 0
      ? ratingValues.reduce((sum, v) => sum + v, 0) / ratingValues.length
      : undefined;
  const uploadedImagesCount = images.filter((image) => image.status === 'uploaded').length;
  const voucherUploaded = voucherStatus === 'uploaded';

  // pendingAudit 优先级最高（由服务端意图驱动）。
  if (step === 'pendingAudit' || submitStatus === 'pending_audit') {
    return <PublishPendingAuditScreen onBackToStore={handleBackToStore} />;
  }

  if (step === 'success') {
    return (
      <PublishSuccessScreen
        onBackToStore={handleBackToStore}
        onViewReview={handleViewReview}
        voucherPending={voucherUploaded}
      />
    );
  }

  return (
    <>
      {step === 'storeSearch' ? (
        <PublishStoreSearchStep
          keyword={keyword}
          onBack={handleBackOrDiscard}
          onCreatePending={handleCreatePending}
          onKeywordChange={setKeyword}
          onScopeChange={setScope}
          onSelectStore={handleSelectStore}
          scope={scope}
        />
      ) : null}

      {step === 'pendingStore' ? (
        <PublishPendingStoreStep
          draft={pendingDraft}
          onBack={handleBackOrDiscard}
          onChange={handlePendingDraftChange}
          onOpenLocationPicker={handleOpenLocationPicker}
          onSubmit={handlePendingSubmit}
        />
      ) : null}

      {step === 'reviewForm' && selectedStore ? (
        <PublishMainFormStep
          category={category}
          content={content}
          images={images}
          isPendingStore={isPendingStore}
          onAddImage={handleAddImage}
          onBack={handleBackOrDiscard}
          onCategoryChange={handleCategoryChange}
          onChangeStore={handleChangeStore}
          onContentChange={handleContentChange}
          onOpenVoucherSheet={() => {
            setSheet('voucher');
          }}
          onPerCapitaChange={handlePerCapitaChange}
          onRatingChange={handleRatingChange}
          onRemoveImage={handleRemoveImage}
          onRetryImage={handleRetryImage}
          onSubmit={handleOpenConfirm}
          onTagToggle={handleTagToggle}
          perCapita={perCapita}
          ratings={ratings}
          store={selectedStore}
          submitStatus={submitStatus}
          submitting={isSubmitting}
          tags={tags}
          voucherStatus={voucherStatus}
          voucherThumbUrl={voucherThumbUrl}
        />
      ) : null}

      <PublishVoucherSheet
        onClose={closeSheet}
        onRemove={handleVoucherRemove}
        onRetry={handleVoucherRetry}
        onSkip={handleVoucherSkip}
        onUpload={handleVoucherUpload}
        status={voucherStatus}
        thumbUrl={voucherThumbUrl}
        visible={sheet === 'voucher'}
      />

      <PublishConfirmDialog
        averageRating={averageRating}
        contentPreview={content}
        imagesCount={uploadedImagesCount}
        onCancel={handleCancelConfirm}
        onConfirm={handleConfirmSubmit}
        storeName={selectedStore?.name ?? '-'}
        visible={sheet === 'confirmSubmit'}
        voucherUploaded={voucherUploaded}
      />

      <PublishLimitDialog onClose={closeSheet} visible={sheet === 'limit'} />

      <PublishDuplicateDialog
        onBackToStore={handleBackToStore}
        onClose={closeSheet}
        onViewExisting={handleBackToStore}
        visible={sheet === 'duplicate'}
      />

      <GuestLoginSheet
        closeLabel={copy.guestLogin.closeLabel}
        description={copy.guestLogin.description}
        onClose={closeSheet}
        onPrimaryAction={handleGuestLoginConfirm}
        primaryActionLabel={copy.guestLogin.primaryAction}
        returnTo={submitReturnTo}
        secondaryActionLabel={copy.guestLogin.secondaryAction}
        title={copy.guestLogin.title}
        triggerSource={copy.guestLogin.triggerSourcePublish}
        visible={sheet === 'login'}
      />
    </>
  );
}
