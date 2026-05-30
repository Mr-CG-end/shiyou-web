import type { SearchStatus } from '@/types/search';

export function shouldShowSearchSuggestions(status: SearchStatus): boolean {
  return status === 'suggestions';
}
