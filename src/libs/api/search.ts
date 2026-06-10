import type { AuthApiResult, AuthError } from '@/types/auth';
import type { HomePagination, ReviewFeedItem } from '@/types/home';
import type { SearchReviewSort, SearchShopResult } from '@/types/search';
import { getBackendJson } from './client';
import { isBackendReviewListData, mapBackendPagination, mapBackendReviewToFeedItem } from './home';
import type { BackendReviewListPayload } from './home';

const SEARCH_ENDPOINT = '/api/v1/search';
const SEARCH_DEFAULT_PAGE = 1;
const SEARCH_DEFAULT_PAGE_SIZE = 20;
const SEARCH_MAX_PAGE_SIZE = 20;

type SearchTab = 'review' | 'shop';

type SearchQuery = {
  keyword: string;
  schoolId: number;
  tab: SearchTab;
  page?: number;
  pageSize?: number;
  sort?: SearchReviewSort;
  // 店铺搜索按校内/校外筛选：1 校内 / 2 校外；不传表示不限。
  shopScope?: 1 | 2;
};

type SearchResults =
  | { tab: 'review'; reviews: ReviewFeedItem[]; pagination: HomePagination }
  | { tab: 'shop'; shops: SearchShopResult[]; pagination: HomePagination };

type BackendSearchData = {
  keyword?: unknown;
  review_tab?: unknown;
  shop_tab?: unknown;
};

type BackendSearchShopItem = {
  id: number;
  name: string;
  address: string;
  avg_score: number | null;
  effective_review_count: number;
  avg_price: number | null;
};

type BackendSearchShopTab = {
  list: BackendSearchShopItem[];
  total: number;
  page: number;
  size: number;
  total_page: number;
};

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: { code: 'network_error', message } };
}

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isBackendSearchShopItem(value: unknown): value is BackendSearchShopItem {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    typeof value.address === 'string' &&
    (value.avg_score === null || typeof value.avg_score === 'number') &&
    typeof value.effective_review_count === 'number' &&
    (value.avg_price === null || typeof value.avg_price === 'number')
  );
}

function isBackendSearchShopTab(value: unknown): value is BackendSearchShopTab {
  return (
    isRecord(value) &&
    Array.isArray(value.list) &&
    value.list.every(isBackendSearchShopItem) &&
    typeof value.total === 'number' &&
    typeof value.page === 'number' &&
    typeof value.size === 'number' &&
    typeof value.total_page === 'number'
  );
}

function mapSearchShopItem(item: BackendSearchShopItem): SearchShopResult {
  return {
    id: String(item.id),
    name: item.name,
    thumb: '',
    location: item.address,
    rating: item.avg_score ?? 0,
    reviewCount: item.effective_review_count,
    pricePerPerson: typeof item.avg_price === 'number' ? String(item.avg_price) : '',
  };
}

function normalizePage(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : SEARCH_DEFAULT_PAGE;
}

function normalizePageSize(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= SEARCH_MAX_PAGE_SIZE
    ? value
    : SEARCH_DEFAULT_PAGE_SIZE;
}

function normalizeSearchSort(value: SearchReviewSort | undefined): 'latest' | 'hot' | null {
  if (value === 'latest' || value === 'hot') {
    return value;
  }
  return null;
}

function buildSearchEndpoint(query: SearchQuery): string {
  const params = new URLSearchParams({
    keyword: query.keyword,
    schoolId: String(query.schoolId),
    tab: query.tab,
    page: String(normalizePage(query.page)),
    size: String(normalizePageSize(query.pageSize)),
  });

  const searchSort = normalizeSearchSort(query.sort);
  if (searchSort) {
    params.set('sort', searchSort);
  }

  if (query.tab === 'shop' && (query.shopScope === 1 || query.shopScope === 2)) {
    params.set('shopScope', String(query.shopScope));
  }

  return `${SEARCH_ENDPOINT}?${params.toString()}`;
}

function mapReviewTab(tab: BackendReviewListPayload): SearchResults {
  return {
    tab: 'review',
    reviews: tab.list.map((item) => mapBackendReviewToFeedItem(item)),
    pagination: mapBackendPagination(tab),
  };
}

function mapShopTab(tab: BackendSearchShopTab): SearchResults {
  return {
    tab: 'shop',
    shops: tab.list.map(mapSearchShopItem),
    pagination: mapBackendPagination(tab),
  };
}

export async function getSearchResults(query: SearchQuery): Promise<AuthApiResult<SearchResults>> {
  const result = await getBackendJson<BackendSearchData>(buildSearchEndpoint(query));

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  if (result.data.code !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }

  const { data } = result.data;
  if (data === null) {
    return makeUnknownError();
  }

  if (query.tab === 'shop') {
    if (isBackendSearchShopTab(data.shop_tab)) {
      return { ok: true, data: mapShopTab(data.shop_tab) };
    }
    return makeUnknownError();
  }

  if (isBackendReviewListData(data.review_tab)) {
    return { ok: true, data: mapReviewTab(data.review_tab) };
  }
  return makeUnknownError();
}
