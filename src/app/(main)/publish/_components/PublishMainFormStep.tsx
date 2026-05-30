'use client';

import { ReceiptText, Send, Store } from 'lucide-react';
import Image from 'next/image';
import { useId, useMemo } from 'react';
import { appCopy } from '@/content/copy';
import type { PublishExistingStore } from '@/content/mock/publish-review';
import {
  getRatingDimensions,
  isPublishMainFormReady,
  PUBLISH_REVIEW_CONTENT_MAX,
  PUBLISH_REVIEW_TAG_MAX,
  validatePublishContent,
  validatePublishPerCapita,
} from '../publish-review-state';
import type {
  PublishRatingDimension,
  PublishVoucherStatus,
  PublishSubmitStatus,
} from '../publish-review-state';
import { PublishImageGrid } from './PublishImageGrid';
import type { PublishReviewImageItem } from './PublishImageGrid';
import { PublishStarRating } from './PublishStarRating';
import { PublishStepHeader } from './PublishStepHeader';

const copy = appCopy.publishReviewPage;
const formCopy = copy.mainForm;

export type PublishRatingsState = Partial<Record<PublishRatingDimension, number>>;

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

type PublishMainFormStepProps = {
  store: PublishExistingStore;
  isPendingStore: boolean;
  content: string;
  ratings: PublishRatingsState;
  images: PublishReviewImageItem[];
  voucherStatus: PublishVoucherStatus;
  voucherThumbUrl?: string;
  tags: string[];
  category: string | undefined;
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
  onTagToggle: (tag: string) => void;
  onCategoryChange: (category: string | undefined) => void;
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
    voucherThumbUrl,
    tags,
    category,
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
    onCategoryChange,
    onPerCapitaChange,
    onSubmit,
    onBack,
  } = props;

  const contentValidation = validatePublishContent(content);
  const perCapitaValidation = validatePublishPerCapita(perCapita);
  const ratingsCount = Object.values(ratings).filter(
    (v): v is number => typeof v === 'number',
  ).length;

  const ready = isPublishMainFormReady({
    storeId: store.id,
    contentLength: contentValidation.length,
    ratingsCount,
    perCapitaValid: perCapitaValidation.ok,
  });

  const dimensions = useMemo(
    () =>
      getRatingDimensions({
        scope: store.scope,
        campusType: store.campusType,
        category: store.category,
      }),
    [store.scope, store.campusType, store.category],
  );

  const titleId = useId();

  // 动态感知并计算缺失的项以生成禁用原因
  const disabledHint = useMemo(() => {
    if (ready) {
      return null;
    }
    const missingItems: string[] = [];
    if (contentValidation.length < 10) {
      missingItems.push(copy.submitBar.missingContent);
    }
    if (ratingsCount === 0) {
      missingItems.push(copy.submitBar.missingRating);
    }
    if (!perCapitaValidation.ok) {
      missingItems.push(copy.submitBar.missingPerCapita);
    }
    if (missingItems.length > 0) {
      return copy.submitBar.disabledHintTemplate(missingItems);
    }
    return copy.submitBar.disabledHint;
  }, [ready, contentValidation.length, ratingsCount, perCapitaValidation.ok]);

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
        <article className="flex items-start gap-3 rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-sy-md bg-sy-border">
            <Image
              alt={copy.storeSummaryCard.thumbAltTemplate(store.name)}
              className="object-cover"
              fill
              sizes="56px"
              src={store.thumbnailUrl}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-[15px] font-semibold text-sy-text">{store.name}</span>
              {isPendingStore ? (
                <span className="rounded-sy-full bg-sy-primary-light px-1.5 py-0.5 text-[11px] text-sy-primary">
                  {copy.storeSummaryCard.pendingBadge}
                </span>
              ) : null}
              <span className="rounded-sy-full bg-sy-bg px-1.5 py-0.5 text-[11px] text-sy-text-secondary ring-1 ring-sy-border">
                {store.scope === 'in'
                  ? copy.storeSummaryCard.campusBadge
                  : copy.storeSummaryCard.offCampusBadge}
              </span>
            </div>
            <p className="truncate text-[12px] text-sy-text-secondary">
              {store.scopeLabel} · {store.category}
            </p>
            <p className="truncate text-[12px] text-sy-text-placeholder">
              {store.locationDescription}
            </p>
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
          <h2 className="text-[14px] font-semibold text-sy-text">{formCopy.sectionTitleRatings}</h2>
          <p className="mt-1 text-[11px] text-sy-text-placeholder">{formCopy.ratingsHint}</p>
        </header>
        {dimensions.map((dim) => (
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
        <button
          className="flex w-full items-center gap-3 text-left disabled:opacity-60"
          disabled={submitting}
          onClick={onOpenVoucherSheet}
          type="button"
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-sy-md bg-sy-primary-light text-sy-primary">
            <ReceiptText aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[14px] font-semibold text-sy-text">
              {formCopy.sectionTitleVoucher}
            </span>
            <VoucherStatusSubLine status={voucherStatus} />
          </div>
          {voucherStatus === 'uploaded' && voucherThumbUrl ? (
            <div className="relative size-12 shrink-0 overflow-hidden rounded-sy-md bg-sy-bg ring-1 ring-sy-border">
              <Image
                alt={formCopy.voucherThumbAlt}
                className="object-cover"
                fill
                sizes="48px"
                src={voucherThumbUrl}
              />
            </div>
          ) : (
            <span className="text-[12px] text-sy-primary">
              {voucherStatus === 'uploaded'
                ? formCopy.voucherReplaceAction
                : formCopy.voucherOpenAction}
            </span>
          )}
        </button>
      </section>

      <section
        className={`mx-4 mt-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ${submitting ? 'pointer-events-none opacity-60' : ''}`}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-sy-text">{formCopy.sectionTitleTags}</h2>
          <span className="text-[11px] text-sy-text-placeholder">
            {tags.length}/{PUBLISH_REVIEW_TAG_MAX}
          </span>
        </header>
        <p className="mb-2 text-[11px] text-sy-text-placeholder">{formCopy.tagsHint}</p>
        <ul className="flex flex-wrap gap-2">
          {copy.presetTags.map((tag) => {
            const active = tags.includes(tag);
            return (
              <li key={tag}>
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-sy-full bg-sy-primary px-3 py-1 text-[12px] font-medium text-sy-primary-foreground'
                      : 'rounded-sy-full bg-sy-bg px-3 py-1 text-[12px] text-sy-text-secondary ring-1 ring-sy-border'
                  }
                  disabled={submitting}
                  onClick={() => {
                    onTagToggle(tag);
                  }}
                  type="button"
                >
                  {tag}
                </button>
              </li>
            );
          })}
        </ul>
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
        <ul className="flex flex-wrap gap-2">
          {copy.presetCategories.map((c) => {
            const active = category === c;
            return (
              <li key={c}>
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-sy-full bg-sy-primary px-3 py-1 text-[12px] font-medium text-sy-primary-foreground'
                      : 'rounded-sy-full bg-sy-bg px-3 py-1 text-[12px] text-sy-text-secondary ring-1 ring-sy-border'
                  }
                  disabled={submitting}
                  onClick={() => {
                    onCategoryChange(active ? undefined : c);
                  }}
                  type="button"
                >
                  {c}
                </button>
              </li>
            );
          })}
        </ul>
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
