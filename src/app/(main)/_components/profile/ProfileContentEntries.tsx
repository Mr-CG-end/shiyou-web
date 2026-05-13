import { PenLine, ThumbsUp, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function ProfileContentEntries() {
  const { entries } = appCopy.profilePage;

  return (
    <div className="mx-4 mt-6">
      <h3 className="text-sy-title mb-3 flex items-center gap-1.5 text-base font-bold before:block before:h-4 before:w-1.5 before:rounded-full before:bg-sy-primary">
        我的内容
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <Link
          className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 p-3 text-left shadow-sy-sm transition-colors active:bg-rose-100"
          href="/profile/reviews"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <PenLine className="size-5 text-rose-500" />
          </div>
          <div className="flex-1">
            <div className="text-sy-title text-sm font-bold">{entries.myReviews.title}</div>
            <div className="mt-0.5 line-clamp-1 text-[10px] text-sy-text/60">
              {entries.myReviews.description}
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-sy-text/40" />
        </Link>
        <Link
          className="flex items-center gap-2 rounded-2xl border border-orange-100 bg-orange-50 p-3 text-left shadow-sy-sm transition-colors active:bg-orange-100"
          href="/profile/likes"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <ThumbsUp className="size-5 text-orange-500" />
          </div>
          <div className="flex-1">
            <div className="text-sy-title text-sm font-bold">{entries.myLikes.title}</div>
            <div className="mt-0.5 line-clamp-1 text-[10px] text-sy-text/60">
              {entries.myLikes.description}
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-sy-text/40" />
        </Link>
      </div>
    </div>
  );
}
