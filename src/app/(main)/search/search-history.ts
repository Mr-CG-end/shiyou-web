const MAX_SEARCH_HISTORY_ITEMS = 10;
const SEARCH_HISTORY_STORAGE_KEY = 'shiyou:search:recent';

function normalizeKeyword(value: string): string {
  return value.trim().replaceAll(/\s+/g, ' ');
}

export function normalizeSearchHistory(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      continue;
    }
    const keyword = normalizeKeyword(item);
    if (!keyword || seen.has(keyword)) {
      continue;
    }
    seen.add(keyword);
    items.push(keyword);
    if (items.length >= MAX_SEARCH_HISTORY_ITEMS) {
      break;
    }
  }
  return items;
}

export function parseSearchHistory(value: string | null): string[] {
  if (!value) {
    return [];
  }

  try {
    return normalizeSearchHistory(JSON.parse(value));
  } catch {
    return [];
  }
}

export function addSearchHistoryItem(items: readonly string[], keyword: string): string[] {
  const normalizedKeyword = normalizeKeyword(keyword);
  if (!normalizedKeyword) {
    return normalizeSearchHistory(items);
  }

  return normalizeSearchHistory([
    normalizedKeyword,
    ...items.filter((item) => normalizeKeyword(item) !== normalizedKeyword),
  ]);
}

export function readSearchHistory(): string[] {
  return parseSearchHistory(window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY));
}

export function writeSearchHistory(items: readonly string[]): void {
  const normalizedItems = normalizeSearchHistory(items);
  if (normalizedItems.length === 0) {
    window.localStorage.removeItem(SEARCH_HISTORY_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(normalizedItems));
}
