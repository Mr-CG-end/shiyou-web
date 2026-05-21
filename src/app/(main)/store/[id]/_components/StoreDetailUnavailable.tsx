'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { appCopy } from '@/content/copy';
import { useHideMainBottomNav } from '../../../MainLayoutShell';

const copy = appCopy.storeDetailPage.states.unavailable;

/**
 * 整页不可访问空态：店铺 ID 缺失、店铺下线或不可访问。
 * 主体居中展示文案与"返回上一页"入口，店铺摘要、评分、信息、评价区与底部主导航全部隐藏。
 * @returns 不可访问整页空态。
 */
export function StoreDetailUnavailable() {
  const router = useRouter();
  useHideMainBottomNav(true);

  return (
    <section className="flex min-h-[calc(100dvh-44px)] flex-col items-center justify-center bg-sy-bg px-6 py-12 text-center">
      <div className="relative mb-6 size-44">
        <Image
          alt={copy.illustrationAlt}
          className="object-contain opacity-90"
          fill
          sizes="176px"
          src="/assets/illustrations/store-detail/store-detail-empty-illustration.webp"
        />
      </div>
      <h2 className="mb-2 text-[18px] font-bold text-sy-text">{copy.title}</h2>
      <p className="mb-8 text-[14px] text-sy-text-secondary">{copy.description}</p>
      <button
        className="text-[14px] font-medium text-sy-text-secondary"
        onClick={() => {
          router.back();
        }}
        type="button"
      >
        {copy.action}
      </button>
    </section>
  );
}
