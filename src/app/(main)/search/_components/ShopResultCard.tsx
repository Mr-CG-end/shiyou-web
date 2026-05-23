import { Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { SearchShopResult } from '@/types/search';

export function ShopResultCard(props: { item: SearchShopResult }) {
  const { item } = props;

  return (
    <article className="rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm">
      <Link className="flex items-start gap-3" href={`/store/${item.id}`}>
        <div className="relative size-20 shrink-0 overflow-hidden rounded-sy-md bg-sy-primary-light">
          <Image
            alt={`${item.name} 店铺缩略图`}
            className="object-cover"
            fill
            sizes="80px"
            src={item.thumb}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-semibold text-sy-text">{item.name}</h3>
          </div>

          <div className="mt-1 flex items-center gap-2 text-xs text-sy-text-secondary">
            <span className="flex items-center gap-0.5 font-semibold text-sy-primary">
              <Star aria-hidden="true" className="size-3.5 fill-sy-primary" strokeWidth={2} />
              {item.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">|</span>
            <span>¥{item.pricePerPerson}/人</span>
            <span aria-hidden="true">|</span>
            <span>{item.reviewCount} 条评价</span>
          </div>

          <p className="mt-1 truncate text-xs text-sy-text-secondary">
            {item.school} · {item.type}
          </p>

          <p className="mt-1 truncate text-xs text-sy-text-secondary">{item.location}</p>

          {item.keyTags.length > 0 ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {item.keyTags.slice(0, 2).map((tag) => (
                <li
                  className="inline-flex items-center rounded-sy-sm bg-sy-primary-light px-1.5 py-0.5 text-[10px] font-medium text-sy-primary"
                  key={tag}
                >
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
