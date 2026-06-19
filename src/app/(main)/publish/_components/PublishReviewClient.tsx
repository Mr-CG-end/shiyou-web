'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import type { ChangeEvent, SetStateAction } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import {
  createPendingShop,
  getApplicableTags,
  getDishCategories,
  getPublishStoreDetail,
  submitReview,
  uploadReviewImage,
  uploadVoucher,
} from '@/libs/api/publish-review';
import type {
  CreatePendingShopPayload,
  PublishNamedOption,
  PublishUploadedAsset,
} from '@/libs/api/publish-review';
import { getStoreDetail } from '@/libs/api/store-detail';
import { syncReviewCachesAfterPublish } from '@/libs/query/review-cache';
import { autoCompressImage } from '@/libs/utils/image-compression';
import type { SearchShopResult } from '@/types/search';
import { GuestLoginSheet } from '../../_components/GuestLoginSheet';
import { useCurrentSchool } from '../../_school/CurrentSchoolContext';
import {
  clearPublishReviewDraft,
  readPublishReviewDraft,
  savePublishReviewDraft,
} from '../publish-draft-state';
import {
  clearPublishPendingStoreDraft,
  isPendingStoreLocationNoteReady,
  readPublishPendingStoreDraft,
  savePublishPendingStoreDraft,
} from '../publish-location-state';
import type { PublishPendingStoreDraft } from '../publish-location-state';
import {
  buildPublishLoginReturnTo,
  PUBLISH_RATING_DIMENSIONS,
  PUBLISH_REVIEW_IMAGE_MAX,
  PUBLISH_REVIEW_IMAGE_MAX_BYTES,
  PUBLISH_REVIEW_IMAGE_SOURCE_MAX_BYTES,
  PUBLISH_REVIEW_TAG_MAX,
  PUBLISH_TAGS_SHOP_TYPE_FALLBACK,
  resolvePublishBackToStoreHref,
  resolvePublishReviewBackAction,
  resolvePublishReviewBackTargetAfterStoreSelection,
  resolvePublishUploadBlockers,
  storeKindToInternalShopType,
  storeKindToScope,
  storeKindToShopScope,
  storeKindToTagsShopType,
  storeDetailToPublishSelectedStore,
  shouldResetPendingStoreDraftOnEntry,
  validatePublishContent,
  validatePublishImage,
  validatePublishPerCapita,
} from '../publish-review-state';
import type {
  PublishRatingDimension,
  PublishReviewBackAction,
  PublishReviewBackTarget,
  PublishScopeFilter,
  PublishSelectedStore,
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
import type { PublishOptionsStatus, PublishRatingsState } from './PublishMainFormStep';
import { PublishPendingAuditScreen } from './PublishPendingAuditScreen';
import { PublishPendingStoreStep } from './PublishPendingStoreStep';
import { PublishStoreSearchStep } from './PublishStoreSearchStep';
import { PublishSuccessScreen } from './PublishSuccessScreen';
import { PublishVoucherSheet } from './PublishVoucherSheet';

const copy = appCopy.publishReviewPage;

type PublishReviewClientProps = {
  initialStep: PublishStep;
  initialSheet: PublishSheet | undefined;
  initialScope: PublishScopeFilter;
  initialSubmitStatus: PublishSubmitStatus;
  initialStoreId?: string;
  previewVoucherUploaded: boolean;
  viewerRole: PublishViewerRole;
};

const EMPTY_PENDING_DRAFT: PublishPendingStoreDraft = {
  name: '',
  categories: [],
  address: '',
  locationNote: '',
};

const STORE_SEARCH_DEBOUNCE_MS = 300;
const TAGS_LIMIT = 10;

type PendingImageCompressionTask = {
  id: string;
  previewUrl: string;
  rawFile: File;
};

function noopCleanup(): void {
  /* no-op cleanup used when optional effects are inactive */
}

// 命中后端重复评价错误（实测 code 3007，message「7天内不能对该店铺重复发布评价」）。
// 当前 submitReview 把后端码归一为 'unknown'，故按 message 关键词兜底匹配。
const DUPLICATE_ERROR_KEYWORDS = ['重复', '7天', '7 天', '已评价', '已发表'];
// 命中当日建店上限的关键词（OAS 未给错误码，先按 message 兜底）。
const LIMIT_ERROR_KEYWORDS = ['上限', '今日', '次数'];

function matchesAny(message: string, keywords: string[]): boolean {
  return keywords.some((keyword) => message.includes(keyword));
}

function resolvePublishLoginReturnTo(): string {
  if (typeof window === 'undefined') {
    return '/publish';
  }

  return buildPublishLoginReturnTo(window.location.search);
}

export function PublishReviewClient({
  initialStep,
  initialSheet,
  initialScope,
  initialSubmitStatus,
  initialStoreId,
  previewVoucherUploaded,
  viewerRole,
}: PublishReviewClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentSchool, isSchoolReady } = useCurrentSchool();

  // 步骤与表单状态都集中在这里，便于在「更换店铺」「返回修改」等动作上正确回退到之前的草稿。
  const [step, setStep] = useState<PublishStep>(initialStep);
  const [sheet, setSheet] = useState<PublishSheet | undefined>(
    viewerRole === 'guest' ? 'login' : initialSheet,
  );
  const [submitStatus, setSubmitStatus] = useState<PublishSubmitStatus>(initialSubmitStatus);
  const [selectedStore, setSelectedStore] = useState<PublishSelectedStore | undefined>();
  const [pendingDraft, setPendingDraft] = useState<PublishPendingStoreDraft>(EMPTY_PENDING_DRAFT);
  const [isPendingStore, setIsPendingStore] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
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
  const [voucherAsset, setVoucherAsset] = useState<PublishUploadedAsset | undefined>();

  const [tagOptions, setTagOptions] = useState<PublishNamedOption[]>([]);
  const [tagsStatus, setTagsStatus] = useState<PublishOptionsStatus>('loading');
  const [tagIds, setTagIds] = useState<number[]>([]);
  // 单调递增 token 触发重拉（「换一批」/重试都用它）；excludeIds 累积已展示过的标签，重试时清空。
  const [tagsReloadToken, setTagsReloadToken] = useState(0);
  const tagExcludeIdsRef = useRef<number[]>([]);

  const [dishCategoryOptions, setDishCategoryOptions] = useState<PublishNamedOption[]>([]);
  const [dishCategoriesStatus, setDishCategoriesStatus] = useState<PublishOptionsStatus>('loading');
  const [dishCategoriesRetryToken, setDishCategoriesRetryToken] = useState(0);
  const [dishCategoryIds, setDishCategoryIds] = useState<number[]>([]);

  const [perCapita, setPerCapita] = useState('');
  const [publishedReviewId, setPublishedReviewId] = useState<string | undefined>();

  const submitReturnTo = '/publish';

  const idSeed = useId();
  const idCounter = useRef(0);
  const tagsSessionIdRef = useRef<string>('');
  // 隐藏的原生文件选择器；点击「添加图片」/「上传凭证」时触发。
  const fileInputRef = useRef<HTMLInputElement>(null);
  const voucherInputRef = useRef<HTMLInputElement>(null);
  // 保存每张图片对应的 File，供上传失败后重试复用。
  const imageFilesRef = useRef<Map<string, File>>(new Map());
  const imagesRef = useRef<PublishReviewImageItem[]>([]);
  const imageCompressionQueueRef = useRef<PendingImageCompressionTask[]>([]);
  const imageCompressionRunningRef = useRef(false);
  const isMountedRef = useRef(true);
  const initialStoreIdAppliedRef = useRef<string | null>(null);
  const voucherUploadTokenRef = useRef(0);
  const reviewFormBackTargetRef = useRef<PublishReviewBackTarget>('entry');
  const createdPendingStoreIdRef = useRef<string | null>(null);
  // 跟踪本地预览用的 objectURL，卸载时统一回收，避免内存泄漏。
  const objectUrlsRef = useRef<Set<string>>(new Set());

  if (tagsSessionIdRef.current === '') {
    tagsSessionIdRef.current = `${idSeed}-tags`;
  }

  useEffect(() => {
    isMountedRef.current = true;
    const objectUrls = objectUrlsRef.current;
    const imageFiles = imageFilesRef.current;
    return () => {
      isMountedRef.current = false;
      imagesRef.current = [];
      imageCompressionQueueRef.current = [];
      imageFiles.clear();
      voucherUploadTokenRef.current += 1;
      for (const url of objectUrls) {
        URL.revokeObjectURL(url);
      }
      objectUrls.clear();
    };
  }, []);

  const revokeObjectUrl = (url: string) => {
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  };

  const updateImages = (action: SetStateAction<PublishReviewImageItem[]>) => {
    if (!isMountedRef.current) {
      return;
    }
    const next = typeof action === 'function' ? action(imagesRef.current) : action;
    imagesRef.current = next;
    setImages(next);
  };

  const isImageActive = (id: string) =>
    isMountedRef.current && imagesRef.current.some((item) => item.id === id);

  const nextVoucherUploadToken = () => {
    voucherUploadTokenRef.current += 1;
    return voucherUploadTokenRef.current;
  };

  // 服务端意图变化时，对齐当前步骤；客户端推进过的步骤只在 URL 显式回退时被覆盖。
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  useEffect(() => {
    if (typeof window !== 'undefined' && shouldResetPendingStoreDraftOnEntry(initialStep)) {
      clearPublishPendingStoreDraft(window.sessionStorage);
    }
  }, [initialStep]);

  useEffect(() => {
    if (!initialStoreId || initialStoreIdAppliedRef.current === initialStoreId) {
      return noopCleanup;
    }

    initialStoreIdAppliedRef.current = initialStoreId;
    let active = true;
    void (async () => {
      const result = await getStoreDetail(initialStoreId);
      if (!active || !result.ok || !result.data) {
        return;
      }
      reviewFormBackTargetRef.current = 'entry';
      createdPendingStoreIdRef.current = null;
      setSelectedStore(storeDetailToPublishSelectedStore(result.data));
      setIsPendingStore(false);
      setStep('reviewForm');
    })();

    return () => {
      active = false;
    };
  }, [initialStoreId]);

  useEffect(() => {
    if (typeof window === 'undefined' || step !== 'pendingStore') {
      return;
    }
    const storedDraft = readPublishPendingStoreDraft(window.sessionStorage);
    if (storedDraft) {
      setPendingDraft(storedDraft);
    }
  }, [step]);

  useEffect(() => {
    if (keyword.trim().length === 0) {
      setDebouncedKeyword('');
      return noopCleanup;
    }

    const timerId = window.setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, STORE_SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [keyword]);

  // 选定店铺后按 tagsShopType 拉推荐标签；「换一批」通过 tagsReloadToken 触发并累积 excludeIds。
  const tagsShopType = selectedStore?.tagsShopType;

  // shopType 变化时（如详情补全后由兜底切到真实类型）清空已排除项，避免跨类型误排除。
  useEffect(() => {
    tagExcludeIdsRef.current = [];
  }, [tagsShopType]);

  useEffect(() => {
    if (step !== 'reviewForm' || tagsShopType === undefined) {
      return noopCleanup;
    }
    let active = true;
    setTagsStatus('loading');
    void (async () => {
      const result = await getApplicableTags({
        shopType: tagsShopType,
        limit: TAGS_LIMIT,
        excludeIds: tagExcludeIdsRef.current,
        sessionId: tagsSessionIdRef.current,
      });
      if (!active) {
        return;
      }
      if (result.ok) {
        setTagOptions(result.data);
        tagExcludeIdsRef.current = [
          ...new Set([...tagExcludeIdsRef.current, ...result.data.map((tag) => tag.id)]),
        ];
        setTagsStatus('success');
        return;
      }
      setTagsStatus('error');
    })();
    return () => {
      active = false;
    };
  }, [step, tagsShopType, tagsReloadToken]);

  // 进入主表单时拉菜品类别（一次性，重试用 token 触发）。
  useEffect(() => {
    if (step !== 'reviewForm' || !selectedStore) {
      return noopCleanup;
    }
    let active = true;
    setDishCategoriesStatus('loading');
    void (async () => {
      const result = await getDishCategories();
      if (!active) {
        return;
      }
      if (result.ok) {
        setDishCategoryOptions(result.data);
        setDishCategoriesStatus('success');
        return;
      }
      setDishCategoriesStatus('error');
    })();
    return () => {
      active = false;
    };
  }, [step, selectedStore, dishCategoriesRetryToken]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      step !== 'reviewForm' ||
      !selectedStore ||
      isPendingStore
    ) {
      return noopCleanup;
    }
    const timer = window.setTimeout(() => {
      savePublishReviewDraft(window.sessionStorage, {
        storeId: selectedStore.id,
        content,
        ratings,
        tagIds,
        dishCategoryIds,
        perCapita,
        uploadedImages: images
          .filter(
            (i): i is PublishReviewImageItem & { asset: PublishUploadedAsset } =>
              i.status === 'uploaded' && i.asset !== undefined,
          )
          .map((i) => i.asset),
        timestamp: Date.now(),
      });
    }, 500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [
    step,
    selectedStore,
    isPendingStore,
    content,
    ratings,
    tagIds,
    dishCategoryIds,
    perCapita,
    images,
  ]);

  const closeSheet = () => {
    setSheet(undefined);
  };

  const clearPendingStoreDraft = () => {
    if (typeof window !== 'undefined') {
      clearPublishPendingStoreDraft(window.sessionStorage);
    }
  };

  const resetStoreSpecificReviewFields = () => {
    setRatings({});
    setTagIds([]);
    setDishCategoryIds([]);
    setPerCapita('');
    tagExcludeIdsRef.current = [];
  };

  const applyBackAction = (action: PublishReviewBackAction) => {
    if (action.type === 'step') {
      setStep(action.step);
      return;
    }
    if (action.type === 'route') {
      router.replace(action.href);
    }
  };

  const handleBackOrDiscard = () => {
    const dirty =
      content.length > 0 ||
      images.length > 0 ||
      tagIds.length > 0 ||
      dishCategoryIds.length > 0 ||
      perCapita.trim().length > 0 ||
      Object.values(ratings).some((v) => typeof v === 'number') ||
      voucherStatus !== 'none';
    applyBackAction(
      resolvePublishReviewBackAction({
        isDirty: dirty,
        isPendingStore,
        reviewFormBackTarget: reviewFormBackTargetRef.current,
        selectedStoreId: selectedStore?.id,
        step,
      }),
    );
  };

  const handleSelectStore = (store: SearchShopResult) => {
    if (viewerRole === 'guest') {
      setSheet('login');
      return;
    }
    if (!isPendingStore && selectedStore?.id === store.id) {
      reviewFormBackTargetRef.current = resolvePublishReviewBackTargetAfterStoreSelection(
        reviewFormBackTargetRef.current,
      );
      createdPendingStoreIdRef.current = null;
      setStep('reviewForm');
      return;
    }
    const hadSelectedStore = Boolean(selectedStore);
    if (hadSelectedStore) {
      resetStoreSpecificReviewFields();
    }
    // 先用搜索结果占位进入主表单，标签按兜底 shopType；再异步补全详情。
    setSelectedStore({
      id: store.id,
      name: store.name,
      address: store.location,
      rating: store.rating > 0 ? store.rating : null,
      reviewCount: store.reviewCount,
      tagsShopType: PUBLISH_TAGS_SHOP_TYPE_FALLBACK,
      isPending: false,
    });
    setIsPendingStore(false);
    createdPendingStoreIdRef.current = null;
    reviewFormBackTargetRef.current = resolvePublishReviewBackTargetAfterStoreSelection(
      reviewFormBackTargetRef.current,
    );

    if (typeof window !== 'undefined') {
      const draft = readPublishReviewDraft(window.sessionStorage);
      if (draft && draft.storeId === store.id) {
        setContent(draft.content);
        setRatings(draft.ratings);
        setTagIds(draft.tagIds);
        setDishCategoryIds(draft.dishCategoryIds);
        setPerCapita(draft.perCapita);
        const restoredImages = draft.uploadedImages.map((asset, idx) => ({
          id: `${idSeed}-img-restored-${idx}`,
          url: asset.display_url,
          asset,
          status: 'uploaded' as const,
        }));
        updateImages(restoredImages);
      }
    }

    setStep('reviewForm');

    void (async () => {
      const result = await getPublishStoreDetail(store.id);
      if (!result.ok) {
        return;
      }
      setSelectedStore((prev) =>
        prev && prev.id === store.id
          ? {
              ...prev,
              scopeLabel: result.data.scopeLabel,
              category: result.data.category,
              locationNote: result.data.locationNote,
              tagsShopType: result.data.tagsShopType,
            }
          : prev,
      );
    })();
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
    const hadSelectedStore = Boolean(selectedStore);
    setPendingDraft(draft);
    createdPendingStoreIdRef.current = null;
    // 走「创建待确认店铺」分支：把刚提交的草稿当作即将创建的店铺关联到主表单。
    const { storeKind } = draft;
    const kindOption = copy.pendingStore.storeKindOptions.find(
      (option) => option.value === storeKind,
    );
    const stub: PublishSelectedStore = {
      // 临时 id；真正的 shopId 在提交时由 createPendingShop 返回。
      id: `pending-${Date.now()}`,
      name: draft.name,
      address: draft.address,
      rating: null,
      reviewCount: 0,
      scopeLabel: kindOption?.label,
      category: draft.categories.join(' · '),
      locationNote: draft.locationNote,
      tagsShopType: storeKind
        ? storeKindToTagsShopType(storeKind)
        : PUBLISH_TAGS_SHOP_TYPE_FALLBACK,
      isPending: true,
    };
    setSelectedStore(stub);
    setIsPendingStore(true);
    if (hadSelectedStore) {
      resetStoreSpecificReviewFields();
    }
    setStep('reviewForm');
  };

  const handleChangeStore = () => {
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

  // 上传单张图片：成功后用后端 URL 替换本地预览并回收 blob，失败则置为可重试态。
  const runImageUpload = async (id: string, file: File, previewUrl: string) => {
    const result = await uploadReviewImage(file);
    if (!isImageActive(id)) {
      imageFilesRef.current.delete(id);
      revokeObjectUrl(previewUrl);
      return;
    }
    if (result.ok) {
      revokeObjectUrl(previewUrl);
      imageFilesRef.current.delete(id);
      updateImages((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, url: result.data.display_url, asset: result.data, status: 'uploaded' }
            : item,
        ),
      );
      return;
    }
    updateImages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'failed' } : item)),
    );
    Toast.show({ icon: 'fail', content: copy.errors.imageUploadFailed });
  };

  const processNextImageCompression = () => {
    if (imageCompressionRunningRef.current) {
      return;
    }
    const task = imageCompressionQueueRef.current.shift();
    if (!task) {
      return;
    }

    imageCompressionRunningRef.current = true;
    void (async () => {
      try {
        if (!isImageActive(task.id)) {
          return;
        }

        const compressedFile = await autoCompressImage(task.rawFile);

        if (!isImageActive(task.id)) {
          return;
        }

        if (compressedFile.size > PUBLISH_REVIEW_IMAGE_MAX_BYTES) {
          revokeObjectUrl(task.previewUrl);
          imageFilesRef.current.delete(task.id);
          updateImages((prev) => prev.filter((item) => item.id !== task.id));
          Toast.show({ icon: 'fail', content: copy.errors.imageSizeInvalid });
          return;
        }

        imageFilesRef.current.set(task.id, compressedFile);
        void runImageUpload(task.id, compressedFile, task.previewUrl);
      } finally {
        imageCompressionRunningRef.current = false;
        if (isMountedRef.current) {
          processNextImageCompression();
        }
      }
    })();
  };

  const startImageUpload = (rawFile: File) => {
    if (!isMountedRef.current) {
      return;
    }
    idCounter.current += 1;
    const id = `${idSeed}-img-${idCounter.current}`;

    const previewUrl = URL.createObjectURL(rawFile);
    objectUrlsRef.current.add(previewUrl);
    updateImages((prev) => [...prev, { id, url: previewUrl, status: 'uploading' }]);
    imageCompressionQueueRef.current.push({ id, previewUrl, rawFile });
    processNextImageCompression();
  };

  const handleImageFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      const remaining = Math.max(PUBLISH_REVIEW_IMAGE_MAX - imagesRef.current.length, 0);
      for (const file of [...fileList].slice(0, remaining)) {
        const validation = validatePublishImage({ type: file.type, size: 0 });
        if (!validation.ok) {
          Toast.show({ icon: 'fail', content: copy.errors.imageFormatInvalid });
          continue;
        }
        if (file.size > PUBLISH_REVIEW_IMAGE_SOURCE_MAX_BYTES) {
          Toast.show({ icon: 'fail', content: copy.errors.imageSourceTooLarge });
          continue;
        }
        startImageUpload(file);
      }
    }
    event.target.value = '';
  };

  const handleAddImage = () => {
    fileInputRef.current?.click();
  };

  const handleRetryImage = (id: string) => {
    const file = imageFilesRef.current.get(id);
    if (!file) {
      return;
    }
    const previewUrl =
      imagesRef.current.find((item) => item.id === id)?.url ?? URL.createObjectURL(file);
    objectUrlsRef.current.add(previewUrl);
    updateImages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'uploading' } : item)),
    );
    void runImageUpload(id, file, previewUrl);
  };

  const handleRemoveImage = (id: string) => {
    const target = imagesRef.current.find((item) => item.id === id);
    if (target?.url.startsWith('blob:')) {
      revokeObjectUrl(target.url);
    }
    imageFilesRef.current.delete(id);
    imageCompressionQueueRef.current = imageCompressionQueueRef.current.filter(
      (task) => task.id !== id,
    );
    updateImages((prev) => prev.filter((item) => item.id !== id));
  };

  const runVoucherUpload = async (file: File, previewUrl: string, token: number) => {
    const result = await uploadVoucher(file);
    if (!isMountedRef.current || token !== voucherUploadTokenRef.current) {
      revokeObjectUrl(previewUrl);
      return;
    }
    if (result.ok) {
      revokeObjectUrl(previewUrl);
      setVoucherThumbUrl(result.data.display_url);
      setVoucherAsset(result.data);
      setVoucherStatus('uploaded');
      return;
    }
    revokeObjectUrl(previewUrl);
    setVoucherThumbUrl(undefined);
    setVoucherStatus('failed');
    Toast.show({ icon: 'fail', content: copy.mainForm.voucherFailureMessage });
  };

  const handleVoucherFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    if (voucherThumbUrl) {
      revokeObjectUrl(voucherThumbUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(previewUrl);
    const token = nextVoucherUploadToken();
    setVoucherThumbUrl(previewUrl);
    setVoucherAsset(undefined);
    setVoucherStatus('uploading');
    void runVoucherUpload(file, previewUrl, token);
  };

  const handleVoucherUpload = () => {
    voucherInputRef.current?.click();
  };

  const handleVoucherRetry = () => {
    handleVoucherUpload();
  };

  const clearVoucher = () => {
    nextVoucherUploadToken();
    if (voucherThumbUrl) {
      revokeObjectUrl(voucherThumbUrl);
    }
    setVoucherStatus('none');
    setVoucherThumbUrl(undefined);
    setVoucherAsset(undefined);
  };

  const handleVoucherRemove = () => {
    clearVoucher();
  };

  const handleVoucherSkip = () => {
    clearVoucher();
    setSheet(undefined);
  };

  const handleTagToggle = (id: number) => {
    setTagIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((tagId) => tagId !== id);
      }
      if (prev.length >= PUBLISH_REVIEW_TAG_MAX) {
        Toast.show({ icon: 'fail', content: copy.mainForm.tagLimitToast });
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleRefreshTags = () => {
    // excludeIds 已在上次成功后累积，这里只需触发重拉。
    setTagsReloadToken((token) => token + 1);
  };

  const handleRetryTags = () => {
    // 重试：清空已排除项，从头拉取。
    tagExcludeIdsRef.current = [];
    setTagsReloadToken((token) => token + 1);
  };

  const handleDishCategoryToggle = (id: number) => {
    setDishCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((dishId) => dishId !== id) : [...prev, id],
    );
  };

  const handleRetryDishCategories = () => {
    setDishCategoriesRetryToken((token) => token + 1);
  };

  const handlePerCapitaChange = (value: string) => {
    setPerCapita(value);
  };

  const ensureUploadsResolved = () => {
    const blockers = resolvePublishUploadBlockers({
      imageStatuses: images.map((image) => image.status),
      voucherStatus,
      hasVoucherAsset: voucherAsset !== undefined,
    });
    if (!blockers.hasUnresolvedImageUpload && !blockers.hasUnresolvedVoucherUpload) {
      return true;
    }

    let message = copy.submitBar.resolveVoucherUpload;
    if (images.some((image) => image.status === 'uploading')) {
      message = copy.submitBar.waitForImages;
    } else if (images.some((image) => image.status === 'failed')) {
      message = copy.submitBar.resolveFailedImages;
    } else if (voucherStatus === 'uploading') {
      message = copy.submitBar.waitForVoucher;
    }
    Toast.show({ icon: 'fail', content: message });
    return false;
  };

  const handleOpenConfirm = () => {
    if (!selectedStore) {
      Toast.show({ icon: 'fail', content: copy.errors.noStoreSelected });
      return;
    }
    const c = validatePublishContent(content);
    if (!c.ok) {
      Toast.show({ icon: 'fail', content: copy.errors.contentRequired });
      return;
    }
    if (PUBLISH_RATING_DIMENSIONS.some((dim) => typeof ratings[dim] !== 'number')) {
      Toast.show({ icon: 'fail', content: copy.errors.ratingRequired });
      return;
    }
    if (!validatePublishPerCapita(perCapita).ok) {
      Toast.show({ icon: 'fail', content: copy.mainForm.perCapitaInvalid });
      return;
    }
    if (!ensureUploadsResolved()) {
      return;
    }
    setSubmitStatus('confirming');
    setSheet('confirmSubmit');
  };

  const buildPendingShopPayload = (
    draft: PublishPendingStoreDraft,
  ): CreatePendingShopPayload | null => {
    if (
      draft.storeKind === undefined ||
      draft.latitude === undefined ||
      draft.longitude === undefined ||
      !isPendingStoreLocationNoteReady(draft.locationNote)
    ) {
      return null;
    }
    const isCampus = storeKindToScope(draft.storeKind) === 'in';
    if (isCampus && draft.schoolId === undefined) {
      // 校内必须选定学校（schoolId），否则后端会报 3001「学校不存在」。
      return null;
    }
    return {
      name: draft.name,
      shopScope: storeKindToShopScope(draft.storeKind),
      internalShopType: storeKindToInternalShopType(draft.storeKind),
      schoolId: isCampus ? draft.schoolId : undefined,
      categories: draft.categories,
      address: draft.address,
      locationNote: draft.locationNote.trim(),
      longitude: draft.longitude,
      latitude: draft.latitude,
    };
  };

  const resolveAvgPrice = (): number | undefined => {
    const trimmed = perCapita.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : undefined;
  };

  const performSubmit = async () => {
    if (!selectedStore) {
      return;
    }
    if (!ensureUploadsResolved()) {
      setSubmitStatus('idle');
      return;
    }

    let shopId = Number(selectedStore.id);
    if (isPendingStore) {
      const createdPendingStoreId = createdPendingStoreIdRef.current;
      if (createdPendingStoreId) {
        shopId = Number(createdPendingStoreId);
      } else {
        const payload = buildPendingShopPayload(pendingDraft);
        if (!payload) {
          setSubmitStatus('error');
          return;
        }
        const created = await createPendingShop(payload);
        if (!created.ok) {
          if (matchesAny(created.error.message, LIMIT_ERROR_KEYWORDS)) {
            setSubmitStatus('idle');
            setSheet('limit');
          } else {
            setSubmitStatus('error');
            Toast.show({ icon: 'fail', content: created.error.message });
          }
          return;
        }
        shopId = created.data;
        createdPendingStoreIdRef.current = String(created.data);
        setSelectedStore((prev) => (prev ? { ...prev, id: String(created.data) } : prev));
      }
    }

    const tasteScore = ratings.taste;
    const priceScore = ratings.value;
    const environmentScore = ratings.env;
    const serviceScore = ratings.service;
    if (
      tasteScore === undefined ||
      priceScore === undefined ||
      environmentScore === undefined ||
      serviceScore === undefined
    ) {
      setSubmitStatus('idle');
      Toast.show({ icon: 'fail', content: copy.errors.ratingRequired });
      return;
    }

    // 可选字段直接传 undefined，由 submitReview 决定是否写入 body。
    const result = await submitReview({
      shopId,
      content,
      tasteScore,
      priceScore,
      environmentScore,
      serviceScore,
      avgPrice: resolveAvgPrice(),
      imageAssets: images
        .filter(
          (item): item is PublishReviewImageItem & { asset: PublishUploadedAsset } =>
            item.status === 'uploaded' && item.asset !== undefined,
        )
        .map((item) => item.asset),
      tagIds,
      dishCategoryIds,
      voucherAsset,
    });

    if (result.ok) {
      await syncReviewCachesAfterPublish(queryClient, String(shopId));
      if (typeof window !== 'undefined') {
        clearPublishReviewDraft(window.sessionStorage);
        clearPublishPendingStoreDraft(window.sessionStorage);
      }
      // 后端发布成功统一返回 { reviewID }，响应无待审核标志；无论店铺是否待确认，一律进入「发布成功」。
      setPublishedReviewId(result.data);
      setSubmitStatus('success');
      setStep('success');
      return;
    }

    if (matchesAny(result.error.message, DUPLICATE_ERROR_KEYWORDS)) {
      setSubmitStatus('idle');
      setSheet('duplicate');
      return;
    }
    setSubmitStatus('error');
    Toast.show({ icon: 'fail', content: result.error.message });
  };

  const handleConfirmSubmit = () => {
    setSheet(undefined);
    setSubmitStatus('submitting');
    void performSubmit();
  };

  const handleCancelConfirm = () => {
    setSubmitStatus('idle');
    setSheet(undefined);
  };

  const handleViewReview = () => {
    clearPendingStoreDraft();
    if (publishedReviewId) {
      router.replace(`/review/${publishedReviewId}`);
      return;
    }
    router.replace('/');
  };

  const handleBackToStore = () => {
    clearPendingStoreDraft();
    router.replace(
      resolvePublishBackToStoreHref({
        createdPendingStoreId: createdPendingStoreIdRef.current,
        isPendingStore,
        selectedStoreId: selectedStore?.id,
      }),
    );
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

  // pendingAudit 仅由 URL（?step=pendingAudit / ?status=pending_audit）驱动，用于设计稿预览；
  // 真实发布成功统一进入「发布成功」，不再自动进入此态。
  // 注意：如果是带凭证的发布 (voucherUploaded)，拦截成功态并统一进入新的高级“凭证审核中”页面。
  if (
    step === 'pendingAudit' ||
    submitStatus === 'pending_audit' ||
    (step === 'success' && voucherUploaded)
  ) {
    return (
      <PublishPendingAuditScreen
        onBackToHome={() => {
          router.replace('/');
        }}
      />
    );
  }

  if (step === 'success') {
    return (
      <PublishSuccessScreen
        onBackToStore={handleBackToStore}
        onViewReview={handleViewReview}
        voucherPending={false} // 已在上方被拦截，因此此处传入 false 即可
      />
    );
  }

  return (
    <>
      <input
        accept="image/jpeg,image/png,image/webp"
        aria-label={copy.mainForm.imagesAddLabel}
        className="hidden"
        multiple
        onChange={handleImageFilesSelected}
        ref={fileInputRef}
        tabIndex={-1}
        type="file"
      />
      <input
        accept="image/jpeg,image/png,image/webp"
        aria-label={copy.voucherSheet.uploadAction}
        className="hidden"
        onChange={handleVoucherFileSelected}
        ref={voucherInputRef}
        tabIndex={-1}
        type="file"
      />

      {step === 'storeSearch' ? (
        <PublishStoreSearchStep
          isSchoolReady={isSchoolReady}
          keyword={keyword}
          onBack={handleBackOrDiscard}
          onCreatePending={handleCreatePending}
          onKeywordChange={setKeyword}
          onScopeChange={setScope}
          onSelectStore={handleSelectStore}
          searchKeyword={debouncedKeyword}
          schoolId={currentSchool?.schoolId ?? null}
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

      {step === 'reviewForm' ? (
        <PublishMainFormStep
          content={content}
          dishCategoriesStatus={dishCategoriesStatus}
          dishCategoryOptions={dishCategoryOptions}
          images={images}
          hasVoucherAsset={voucherAsset !== undefined}
          isPendingStore={isPendingStore}
          onAddImage={handleAddImage}
          onBack={handleBackOrDiscard}
          onChangeStore={handleChangeStore}
          onContentChange={handleContentChange}
          onDishCategoryToggle={handleDishCategoryToggle}
          onOpenVoucherSheet={() => {
            setSheet('voucher');
          }}
          onPerCapitaChange={handlePerCapitaChange}
          onRatingChange={handleRatingChange}
          onRefreshTags={handleRefreshTags}
          onRemoveImage={handleRemoveImage}
          onRetryDishCategories={handleRetryDishCategories}
          onRetryImage={handleRetryImage}
          onRetryTags={handleRetryTags}
          onSubmit={handleOpenConfirm}
          onTagToggle={handleTagToggle}
          perCapita={perCapita}
          ratings={ratings}
          selectedDishCategoryIds={dishCategoryIds}
          selectedTagIds={tagIds}
          store={selectedStore}
          submitStatus={submitStatus}
          submitting={isSubmitting}
          tagOptions={tagOptions}
          tagsStatus={tagsStatus}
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
