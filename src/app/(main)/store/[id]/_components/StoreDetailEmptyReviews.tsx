import Image from 'next/image';
import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.states.emptyReviews;

/**
 * 评价区子态空态：仅在评价列表内展示文案，不重复"去评价"按钮。
 * 主操作仍由店铺摘要区主按钮承担，符合 spec 第 5 项约束。
 * @returns 评价区轻量空态。
 */
export function StoreDetailEmptyReviews() {
  return (
    <section className="mt-3 px-3">
      <div className="flex flex-col items-center justify-center rounded-sy-lg bg-sy-bg-card px-6 py-12 text-center shadow-sy-sm">
        <div className="relative mb-4 size-32">
          <Image
            alt={copy.illustrationAlt}
            className="object-contain opacity-90"
            fill
            sizes="128px"
            src="/assets/illustrations/store-detail/store-detail-empty-illustration.webp"
          />
        </div>
        <h3 className="text-[15px] font-bold text-sy-text">{copy.title}</h3>
        <p className="mt-1 text-[13px] text-sy-text-secondary">{copy.description}</p>
      </div>
    </section>
  );
}
