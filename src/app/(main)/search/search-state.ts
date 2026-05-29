import type { SearchStatus } from '@/types/search';

export function getMockSearchStatus(keyword: string): SearchStatus {
  const value = keyword.trim();

  if (!value) {
    return 'suggestions';
  }

  if (value === 'error') {
    return 'error';
  }

  if (value === 'empty') {
    return 'empty';
  }

  return 'normal';
}
