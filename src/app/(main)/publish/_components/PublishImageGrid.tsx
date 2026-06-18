'use client';

import { ImageViewer } from 'antd-mobile';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { appCopy } from '@/content/copy';
import type { PublishUploadedAsset } from '@/libs/api/publish-review';
import { PUBLISH_REVIEW_IMAGE_MAX } from '../publish-review-state';

const formCopy = appCopy.publishReviewPage.mainForm;

export type PublishReviewImageItem = {
  id: string;
  url: string;
  asset?: PublishUploadedAsset;
  status: 'uploading' | 'uploaded' | 'failed';
};

type PublishImageGridProps = {
  images: PublishReviewImageItem[];
  disabled?: boolean;
  onAdd: () => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
};

export function PublishImageGrid({
  images,
  disabled = false,
  onAdd,
  onRetry,
  onRemove,
}: PublishImageGridProps) {
  const previewImages = images.filter((item) => item.status === 'uploaded');

  function handlePreview(item: PublishReviewImageItem) {
    const defaultIndex = previewImages.findIndex((image) => image.id === item.id);
    if (defaultIndex === -1) {
      return;
    }
    ImageViewer.Multi.show({
      images: previewImages.map((image) => image.url),
      defaultIndex,
    });
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {images.map((item, index) => (
        <div
          className="relative aspect-square overflow-hidden rounded-sy-md bg-sy-bg ring-1 ring-sy-border"
          key={item.id}
        >
          {item.status === 'uploaded' ? (
            <button
              aria-label={formCopy.imagePreviewLabel}
              className="absolute inset-0 block"
              disabled={disabled}
              onClick={() => {
                handlePreview(item);
              }}
              type="button"
            >
              <Image
                alt={formCopy.imageAltTemplate(index + 1)}
                className="object-cover"
                fill
                sizes="(max-width: 448px) 30vw, 130px"
                src={item.url}
              />
            </button>
          ) : (
            <Image
              alt={formCopy.imageAltTemplate(index + 1)}
              className="object-cover"
              fill
              sizes="(max-width: 448px) 30vw, 130px"
              src={item.url}
              // 上传中/失败展示的是本地 blob 预览，绕过图片优化器避免远端解析失败。
              unoptimized
            />
          )}
          {item.status === 'uploaded' ? null : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/40 text-[11px] text-white">
              {item.status === 'uploading' ? (
                <span>{formCopy.imageUploadingLabel}</span>
              ) : (
                <>
                  <span>{formCopy.imageFailedLabel}</span>
                  <button
                    aria-label={formCopy.imageRetryLabel}
                    className="inline-flex items-center gap-1 rounded-sy-full bg-white/20 px-2 py-0.5"
                    disabled={disabled}
                    onClick={() => {
                      onRetry(item.id);
                    }}
                    type="button"
                  >
                    <RefreshCw aria-hidden="true" className="size-3" strokeWidth={2} />
                    {formCopy.imageRetryLabel}
                  </button>
                </>
              )}
            </div>
          )}
          <button
            aria-label={formCopy.imageDeleteLabel}
            className="absolute top-1 right-1 z-10 inline-flex size-6 items-center justify-center rounded-sy-full bg-black/40 text-white"
            disabled={disabled}
            onClick={() => {
              onRemove(item.id);
            }}
            type="button"
          >
            <Trash2 aria-hidden="true" className="size-3.5" strokeWidth={2} />
          </button>
        </div>
      ))}
      {images.length < PUBLISH_REVIEW_IMAGE_MAX ? (
        <button
          aria-label={formCopy.imagesAddLabel}
          className="flex aspect-square flex-col items-center justify-center gap-1 rounded-sy-md border-2 border-dashed border-sy-border bg-sy-bg-card text-sy-text-placeholder transition-colors active:bg-sy-primary-light"
          disabled={disabled}
          onClick={onAdd}
          type="button"
        >
          <ImagePlus aria-hidden="true" className="size-6" strokeWidth={1.6} />
          <span className="text-[11px]">
            {formCopy.imagesCountTemplate(images.length, PUBLISH_REVIEW_IMAGE_MAX)}
          </span>
        </button>
      ) : null}
    </div>
  );
}
