import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('queryKeys', () => {
  it('normalizes object key order', () => {
    expect(queryKeys.homeSnapshot({ page: 1, pageSize: 20, dishCategory: 'canteen' })).toEqual(
      queryKeys.homeSnapshot({ dishCategory: 'canteen', pageSize: 20, page: 1 }),
    );
  });

  it('drops empty and undefined values from query keys', () => {
    expect(
      queryKeys.searchResults({ keyword: '食堂', page: 1, pageSize: 20, tab: 'review' }),
    ).toEqual(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        sort: undefined,
        tab: 'review',
      }),
    );
  });
});
