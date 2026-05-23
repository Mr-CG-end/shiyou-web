import { Search } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function HomeSearchBar() {
  return (
    <div className="relative z-10 -mt-8 px-5">
      <Link
        aria-label={appCopy.homePage.searchAriaLabel}
        className="flex h-9 w-[70%] items-center gap-2 rounded-sy-full bg-sy-bg-card px-4 shadow-sy-md"
        href="/search"
      >
        <Search aria-hidden="true" className="size-4 text-sy-text-secondary" strokeWidth={2} />
        <span className="flex-1 truncate text-[13px] text-sy-text-placeholder">
          {appCopy.homePage.searchPlaceholder}
        </span>
      </Link>
    </div>
  );
}
