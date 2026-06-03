import { ImageOff, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import type { SearchShopResult } from '@/types/search';

export function ShopResultCard(props: { item: SearchShopResult }) {
  const { item } = props;
  const copy = appCopy.searchPage.shopCard;
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <Link className="block rounded-sy-lg bg-sy-bg-card p-3 shadow-sy-sm" href={`/store/${item.id}`}>
      <article className="flex items-start gap-3">
        <div className="bg-sy-bg-secondary relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-sy-md border border-sy-border">
          {!item.thumb || thumbFailed ? (
            <ImageOff className="size-5 text-sy-text-placeholder opacity-60" strokeWidth={1.5} />
          ) : (
            <Image
              alt={copy.thumbAltTemplate(item.name)}
              className="object-cover"
              fill
              onError={() => {
                setThumbFailed(true);
              }}
              sizes="80px"
              src={item.thumb}
            />
          )}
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
