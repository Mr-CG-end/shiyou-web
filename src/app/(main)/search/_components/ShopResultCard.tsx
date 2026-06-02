import { Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { appCopy } from '@/content/copy';
import type { SearchShopResult } from '@/types/search';

export function ShopResultCard(props: { item: SearchShopResult }) {
  const { item } = props;
  const copy = appCopy.searchPage.shopCard;

  return (
    <Link className="block rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm" href={`/store/${item.id}`}>
      <article className="flex items-start gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-sy-md bg-sy-primary-light">
          <Image
            alt={copy.thumbAltTemplate(item.name)}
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
            <span>{copy.priceTemplate(item.pricePerPerson)}</span>
            <span aria-hidden="true">|</span>
            <span>{copy.reviewCountTemplate(item.reviewCount)}</span>
          </div>

          <p className="mt-1 truncate text-xs text-sy-text-secondary">{item.location}</p>
        </div>
      </article>
    </Link>
  );
}
