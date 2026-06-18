'use client';

import { ReceiptText, RefreshCw, Send, Store } from 'lucide-react';
import Image from 'next/image';
import { useId, useMemo } from 'react';
import { appCopy } from '@/content/copy';
import type { PublishNamedOption } from '@/libs/api/publish-review';
import {
  isPublishMainFormReady,
  PUBLISH_RATING_DIMENSIONS,
  PUBLISH_REVIEW_CONTENT_MAX,
  PUBLISH_REVIEW_CONTENT_MIN,
  PUBLISH_REVIEW_TAG_MAX,
  resolvePublishUploadBlockers,
  validatePublishContent,
  validatePublishPerCapita,
} from '../publish-review-state';
import type {
  PublishRatingDimension,
  PublishSelectedStore,
  PublishSubmitStatus,
  PublishVoucherStatus,
} from '../publish-review-state';
import { PublishImageGrid } from './PublishImageGrid';
import type { PublishReviewImageItem } from './PublishImageGrid';
import { PublishStarRating } from './PublishStarRating';
import { PublishStepHeader } from './PublishStepHeader';

const copy = appCopy.publishReviewPage;
const formCopy = copy.mainForm;

export type PublishRatingsState = Partial<Record<PublishRatingDimension, number>>;

// 标签 / 菜品类别的异步加载态。
export type PublishOptionsStatus = 'loading' | 'success' | 'error';

type OptionChipPickerProps = {
  status: PublishOptionsStatus;
  options: PublishNamedOption[];
  selectedIds: number[];
  disabled: boolean;
  loadingLabel: string;
  errorLabel: string;
  emptyLabel: string;
  onToggle: (id: number) => void;
  onRetry: () => void;
};

// 标签 / 菜品类别共用的「加载中 / 失败重试 / 空态 / chips 多选」渲染，避免主组件分支过多。
function OptionChipPicker({
  status,
  options,
  selectedIds,
  disabled,
  loadingLabel,
  errorLabel,
  emptyLabel,
  onToggle,
  onRetry,
}: OptionChipPickerProps) {
  if (status === 'loading') {
    return <p className="text-[12px] text-sy-text-placeholder">{loadingLabel}</p>;
  }
  if (status === 'error') {
    return (
      <button
        className="text-[12px] text-sy-error"
        disabled={disabled}
        onClick={onRetry}
        type="button"
      >
        {errorLabel}
      </button>
    );
  }
  if (options.length === 0) {
    return <p className="text-[12px] text-sy-text-placeholder">{emptyLabel}</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = selectedIds.includes(option.id);
        return (
          <li key={option.id}>
            <button
              aria-pressed={active}
              className={
                active
                  ? 'rounded-sy-full bg-sy-primary px-3 py-1 text-[12px] font-medium text-sy-primary-foreground'
                  : 'rounded-sy-full bg-sy-bg px-3 py-1 text-[12px] text-sy-text-secondary ring-1 ring-sy-border'
              }
              disabled={disabled}
              onClick={() => {
                onToggle(option.id);
              }}
              type="button"
            >
              {option.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function StoreDependentOptionChipPicker({
  storeSelected,
  storeRequiredLabel,
  ...props
}: OptionChipPickerProps & {
  storeSelected: boolean;
  storeRequiredLabel: string;
}) {
  return (
    <OptionChipPicker
      {...props}
      emptyLabel={storeSelected ? props.emptyLabel : storeRequiredLabel}
      options={storeSelected ? props.options : []}
      status={storeSelected ? props.status : 'success'}
    />
  );
}

function VoucherStatusSubLine({ status }: { status: PublishVoucherStatus }) {
  if (status === 'uploaded') {
    return (
      <span className="mt-0.5 text-[12px] text-sy-primary">{formCopy.voucherStatusUploaded}</span>
    );
  }
  if (status === 'uploading') {
    return (
      <span className="mt-0.5 text-[12px] text-sy-text-secondary">
        {formCopy.voucherStatusUploading}
      </span>
    );
  }
  if (status === 'failed') {
    return <span className="mt-0.5 text-[12px] text-sy-error">{formCopy.voucherStatusFailed}</span>;
  }
  return (
    <span className="mt-0.5 text-[12px] text-sy-text-secondary">
      {formCopy.voucherEntryDescription}
    </span>
  );
}

function StoreSummaryCard({
  store,
  isPendingStore,
  submitting,
  onChangeStore,
}: {
  store?: PublishSelectedStore;
  isPendingStore: boolean;
  submitting: boolean;
  onChangeStore: () => void;
}) {
  if (!store) {
    return (
      <button
        aria-label={formCopy.storeSelectAriaLabel}
        className="flex w-full items-center justify-between gap-3 rounded-sy-lg bg-sy-bg-card p-3 text-left shadow-sy-sm ring-1 ring-sy-primary/15 transition-colors active:bg-sy-primary-light/60 disabled:opacity-60"
        disabled={submitting}
        onClick={onChangeStore}
        type="button"
      >
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-sy-md bg-sy-primary-light text-sy-primary">
          <Store aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-sy-text">
            {formCopy.storeEmptyTitle}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-[12px] leading-5 text-sy-text-secondary">
            {formCopy.storeEmptyDescription}
          </span>
        </span>
        <span className="shrink-0 rounded-sy-full bg-sy-bg px-3 py-1 text-[12px] font-medium text-sy-primary ring-1 ring-sy-primary/20">
          {formCopy.storeSelectAction}
        </span>
      </button>
    );
  }

  const metaLine = [store.scopeLabel, store.category].filter(Boolean).join(' · ');
  const subLine = store.locationNote ?? store.address;
  return (
    <article className="flex items-start gap-3 rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold text-sy-text">{store.name}</span>
          {isPendingStore ? (
            <span className="rounded-sy-full bg-sy-primary-light px-1.5 py-0.5 text-[11px] text-sy-primary">
              {copy.storeSummaryCard.pendingBadge}
            </span>
          ) : null}
        </div>
        {metaLine ? (
          <p className="truncate text-[12px] text-sy-text-secondary">{metaLine}</p>
        ) : null}
        {subLine ? (
          <p className="truncate text-[12px] text-sy-text-placeholder">{subLine}</p>
        ) : null}
      </div>
      <button
        aria-label={copy.storeSummaryCard.changeAriaLabel}
        className="inline-flex h-7 items-center gap-1 self-center rounded-sy-full border border-sy-border bg-sy-bg-card px-2 text-[12px] text-sy-text-secondary disabled:opacity-50"
        disabled={submitting}
        onClick={onChangeStore}
        type="button"
      >
        <Store aria-hidden="true" className="size-3.5" strokeWidth={2} />
        {copy.storeSummaryCard.changeAction}
      </button>
    </article>
  );
}

function VoucherEntryCard({
  status,
  thumbUrl,
  submitting,
  onOpen,
}: {
  status: PublishVoucherStatus;
  thumbUrl?: string;
  submitting: boolean;
  onOpen: () => void;
}) {
  const showThumb = status === 'uploaded' && Boolean(thumbUrl);
  return (
    <button
      className="flex w-full items-center gap-3 text-left disabled:opacity-60"
      disabled={submitting}
      onClick={onOpen}
      type="button"
    >
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-sy-md bg-sy-primary-light text-sy-primary">
        <ReceiptText aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[14px] font-semibold text-sy-text">
          {formCopy.sectionTitleVoucher}
        </span>
        <VoucherStatusSubLine status={status} />
      </div>
      {showThumb && thumbUrl ? (
        <div className="relative size-12 shrink-0 overflow-hidden rounded-sy-md bg-sy-bg ring-1 ring-sy-border">
          <Image
            alt={formCopy.voucherThumbAlt}
            className="object-cover"
            fill
            sizes="48px"
            src={thumbUrl}
            unoptimized
          />
        </div>
      ) : (
        <span className="text-[12px] text-sy-primary">
          {status === 'uploaded' ? formCopy.voucherReplaceAction : formCopy.voucherOpenAction}
        </span>
      )}
    </button>
  );
}

export type PublishMainFormStepProps = {
  store?: PublishSelectedStore;
  isPendingStore: boolean;
  content: string;
  ratings: PublishRatingsState;
  images: PublishReviewImageItem[];
  voucherStatus: PublishVoucherStatus;
  hasVoucherAsset: boolean;
  voucherThumbUrl?: string;
  tagOptions: PublishNamedOption[];
  tagsStatus: PublishOptionsStatus;
  selectedTagIds: number[];
  dishCategoryOptions: PublishNamedOption[];
  dishCategoriesStatus: PublishOptionsStatus;
  selectedDishCategoryIds: number[];
  perCapita: string;
  submitting: boolean;
  submitStatus?: PublishSubmitStatus;
  onChangeStore: () => void;
  onContentChange: (value: string) => void;
  onRatingChange: (dim: PublishRatingDimension, value: number | undefined) => void;
  onAddImage: () => void;
  onRetryImage: (id: string) => void;
  onRemoveImage: (id: string) => void;
  onOpenVoucherSheet: () => void;
  onTagToggle: (id: number) => void;
  onRefreshTags: () => void;
  onRetryTags: () => void;
  onDishCategoryToggle: (id: number) => void;
  onRetryDishCategories: () => void;
  onPerCapitaChange: (value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
};

export function PublishMainFormStep(props: PublishMainFormStepProps) {
  const {
    store,
    isPendingStore,
    content,
    ratings,
    images,
    voucherStatus,
    hasVoucherAsset,
    voucherThumbUrl,
    tagOptions,
    tagsStatus,
    selectedTagIds,
    dishCategoryOptions,
    dishCategoriesStatus,
    selectedDishCategoryIds,
    perCapita,
    submitting,
    submitStatus,
    onChangeStore,
    onContentChange,
    onRatingChange,
    onAddImage,
    onRetryImage,
    onRemoveImage,
    onOpenVoucherSheet,
    onTagToggle,
    onRefreshTags,
    onRetryTags,
    onDishCategoryToggle,
    onRetryDishCategories,
    onPerCapitaChange,
    onSubmit,
    onBack,
  } = props;

  const contentValidation = validatePublishContent(content);
  const perCapitaValidation = validatePublishPerCapita(perCapita);
  const ratingsCount = Object.values(ratings).filter(
    (v): v is number => typeof v === 'number',
  ).length;
  const uploadBlockers = resolvePublishUploadBlockers({
    imageStatuses: images.map((image) => image.status),
    voucherStatus,
    hasVoucherAsset,
  });

  const ready = isPublishMainFormReady({
    storeId: store?.id,
    contentLength: contentValidation.length,
    ratingsCount,
    perCapitaValid: perCapitaValidation.ok,
    ...uploadBlockers,
  });

  const titleId = useId();

  // 动态感知并计算缺失的项以生成禁用原因
  const disabledHint = useMemo(() => {
    if (ready) {
      return null;
    }
    const missingItems: string[] = [];
    if (!store) {
      missingItems.push(copy.submitBar.missingStore);
    }
    if (contentValidation.length < PUBLISH_REVIEW_CONTENT_MIN) {
      missingItems.push(copy.submitBar.missingContent);
    }
    if (ratingsCount < PUBLISH_RATING_DIMENSIONS.length) {
      missingItems.push(copy.submitBar.missingRating);
    }
    if (!perCapitaValidation.ok) {
      missingItems.push(copy.submitBar.missingPerCapita);
    }
    if (images.some((image) => image.status === 'uploading')) {
      missingItems.push(copy.submitBar.waitForImages);
    }
    if (images.some((image) => image.status === 'failed')) {
      missingItems.push(copy.submitBar.resolveFailedImages);
    }
    if (voucherStatus === 'uploading') {
      missingItems.push(copy.submitBar.waitForVoucher);
    }
    if (voucherStatus === 'failed' || (voucherStatus === 'uploaded' && !hasVoucherAsset)) {
      missingItems.push(copy.submitBar.resolveVoucherUpload);
    }
    if (missingItems.length > 0) {
      return copy.submitBar.disabledHintTemplate(missingItems);
    }
    return copy.submitBar.disabledHint;
  }, [
    ready,
    store,
    contentValidation.length,
    ratingsCount,
    perCapitaValidation.ok,
    images,
    voucherStatus,
    hasVoucherAsset,
  ]);

  // 根据提交状态计算按钮文案，避免嵌套三元组导致 Lint 报错
  const submitButtonText = useMemo(() => {
    if (submitting) {
      return copy.submitBar.submittingLabel;
    }
    if (submitStatus === 'error') {
      return copy.errors.submitFailedRetry;
    }
    return copy.submitBar.submitLabel;
  }, [submitting, submitStatus]);

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-28">
      <PublishStepHeader onBack={onBack} title={copy.navTitle} />

      <h1 aria-label={copy.accessibility.mainTitleAriaLabel} className="sr-only" id={titleId}>
        {copy.navTitle}
      </h1>

      <section className="px-4 pt-3">
        <h2 className="mb-2 text-[14px] font-semibold text-sy-text">
          {formCopy.sectionTitleStore}
        </h2>
        <StoreSummaryCard
          isPendingStore={isPendingStore}
          onChangeStore={onChangeStore}
          store={store}
          submitting={submitting}
        />
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <h2 className="mb-2 text-[14px] font-semibold text-sy-text">
          {formCopy.sectionTitleContent}
        </h2>
        <textarea
          className="min-h-32 w-full resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] leading-6 text-sy-text outline-none focus:border-sy-primary disabled:bg-sy-bg-card disabled:opacity-60"
          disabled={submitting}
          maxLength={PUBLISH_REVIEW_CONTENT_MAX}
          onChange={(event) => {
            onContentChange(event.target.value);
          }}
          placeholder={formCopy.contentPlaceholder}
          value={content}
        />
        <p className="mt-2 text-right text-[11px] text-sy-text-placeholder">
          {formCopy.contentCounterTemplate(contentValidation.length, PUBLISH_REVIEW_CONTENT_MAX)}
        </p>
      </section>

      <section
        className={`mx-4 mt-3 flex flex-col gap-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <header>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[14px] font-semibold text-sy-text">
              {formCopy.sectionTitleRatings}
            </h2>
            <span className="shrink-0 rounded-sy-full bg-sy-primary-light px-2 py-0.5 text-[11px] font-medium text-sy-primary">
              {formCopy.ratingProgressTemplate(ratingsCount, PUBLISH_RATING_DIMENSIONS.length)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-sy-text-placeholder">{formCopy.ratingsHint}</p>
        </header>
        {PUBLISH_RATING_DIMENSIONS.map((dim) => (
          <PublishStarRating
            disabled={submitting}
            key={dim}
            label={copy.ratingDimensions[dim]}
            onChange={(next) => {
              onRatingChange(dim, next);
            }}
            value={ratings[dim]}
          />
        ))}
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-sy-text">{formCopy.sectionTitleImages}</h2>
          <span className="text-[11px] text-sy-text-placeholder">{formCopy.imagesHint}</span>
        </header>
        <PublishImageGrid
          disabled={submitting}
          images={images}
          onAdd={onAddImage}
          onRemove={onRemoveImage}
          onRetry={onRetryImage}
        />
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <VoucherEntryCard
          onOpen={onOpenVoucherSheet}
          status={voucherStatus}
          submitting={submitting}
          thumbUrl={voucherThumbUrl}
        />
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-sy-text">{formCopy.sectionTitleTags}</h2>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-sy-text-placeholder">
              {selectedTagIds.length}/{PUBLISH_REVIEW_TAG_MAX}
            </span>
            {tagsStatus === 'success' && tagOptions.length > 0 ? (
              <button
                className="inline-flex items-center gap-1 text-[12px] text-sy-primary disabled:opacity-50"
                disabled={submitting}
                onClick={onRefreshTags}
                type="button"
              >
                <RefreshCw aria-hidden="true" className="size-3" strokeWidth={2} />
                {formCopy.tagsRefreshAction}
              </button>
            ) : null}
          </div>
        </header>
        <p className="mb-2 text-[11px] text-sy-text-placeholder">{formCopy.tagsHint}</p>
        <StoreDependentOptionChipPicker
          disabled={submitting}
          emptyLabel={formCopy.tagsEmptyLabel}
          errorLabel={formCopy.tagsErrorLabel}
          loadingLabel={formCopy.tagsLoadingLabel}
          onRetry={onRetryTags}
          onToggle={onTagToggle}
          options={tagOptions}
          selectedIds={selectedTagIds}
          status={tagsStatus}
          storeRequiredLabel={formCopy.tagsNeedStoreLabel}
          storeSelected={Boolean(store)}
        />
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-sy-text">
            {formCopy.sectionTitleCategory}
          </h2>
          <span className="text-[11px] text-sy-text-placeholder">{formCopy.categoryHint}</span>
        </header>
        <StoreDependentOptionChipPicker
          disabled={submitting}
          emptyLabel={formCopy.categoryEmptyLabel}
          errorLabel={formCopy.categoryErrorLabel}
          loadingLabel={formCopy.categoryLoadingLabel}
          onRetry={onRetryDishCategories}
          onToggle={onDishCategoryToggle}
          options={dishCategoryOptions}
          selectedIds={selectedDishCategoryIds}
          status={dishCategoriesStatus}
          storeRequiredLabel={formCopy.categoryNeedStoreLabel}
          storeSelected={Boolean(store)}
        />
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <h2 className="mb-2 text-[14px] font-semibold text-sy-text">
          {formCopy.sectionTitlePerCapita}
        </h2>
        <div className="flex items-center gap-2">
          <input
            className="h-10 w-32 rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-[14px] text-sy-text outline-none focus:border-sy-primary disabled:bg-sy-bg-card disabled:opacity-60"
            disabled={submitting}
            inputMode="numeric"
            onChange={(event) => {
              onPerCapitaChange(event.target.value);
            }}
            placeholder={formCopy.perCapitaPlaceholder}
            value={perCapita}
          />
          <span className="text-[13px] text-sy-text-secondary">{formCopy.perCapitaSuffix}</span>
        </div>
        {perCapitaValidation.ok ? null : (
          <p className="mt-1 text-[11px] text-sy-error">{formCopy.perCapitaInvalid}</p>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-sy-border bg-sy-bg-card/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur">
        {submitStatus === 'error' && (
          <p className="mb-2 text-center text-[12px] font-medium text-sy-error">
            {copy.errors.submitFailedDescription}
          </p>
        )}
        <button
          className={
            ready && !submitting
              ? 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-sy-full bg-sy-primary text-[15px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover'
              : 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-sy-full bg-sy-primary/40 text-[15px] font-medium text-sy-primary-foreground'
          }
          disabled={!ready || submitting}
          onClick={onSubmit}
          type="button"
        >
          <Send aria-hidden="true" className="size-4" strokeWidth={2} />
          {submitButtonText}
        </button>
        {ready ? null : (
          <p className="mt-2 text-center text-[11px] text-sy-text-placeholder">{disabledHint}</p>
        )}
      </div>
    </div>
  );
}
