'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.states.error;

type StoreDetailErrorStateProps = {
  onRetry: () => void;
};

/**
 * 错误态：网络超时或接口失败。
 * "重新加载"保留主按钮背景；spec 中的"纯文本"指按钮内容不带图标。
 * @param props - 组件属性。
 * @param props.onRetry - 重试回调。
 * @returns 错误整页提示。
 */
export function StoreDetailErrorState({ onRetry }: StoreDetailErrorStateProps) {
  const router = useRouter();

  return (
    <section className="flex min-h-[calc(100dvh-44px)] flex-col items-center justify-center bg-sy-bg px-6 py-12 text-center">
      <div className="relative mb-6 size-44">
        <Image
          alt={copy.illustrationAlt}
          className="object-contain opacity-90"
          fill
          sizes="176px"
          src="/assets/illustrations/store-detail/store-detail-error-illustration.webp"
        />
      </div>
      <h2 className="mb-2 text-[18px] font-bold text-sy-text">{copy.title}</h2>
      <p className="mb-8 text-[14px] text-sy-text-secondary">{copy.description}</p>
      <div className="flex flex-col items-center gap-3">
        <button
          className="rounded-sy-full bg-sy-primary px-10 py-2.5 text-[14px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover"
          onClick={onRetry}
          type="button"
        >
          {copy.retryAction}
        </button>
        <button
          className="text-[14px] text-sy-text-secondary"
          onClick={() => {
            router.back();
          }}
          type="button"
        >
          {copy.backAction}
        </button>
      </div>
    </section>
  );
}
