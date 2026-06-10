import { describe, expect, it } from 'vitest';
import { queryKeys } from './keys';

describe('queryKeys', () => {
  it('normalizes object key order', () => {
    expect(
      queryKeys.homeSnapshot({
        page: 1,
        pageSize: 20,
        schoolId: 4,
        dishCategory: 'canteen',
      }),
    ).toEqual(
      queryKeys.homeSnapshot({
        dishCategory: 'canteen',
        pageSize: 20,
        page: 1,
        schoolId: 4,
      }),
    );
  });

  it('drops empty and undefined values from query keys', () => {
    expect(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
    ).toEqual(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        sort: undefined,
        tab: 'review',
      }),
    );
  });

  it('separates search caches by school', () => {
    expect(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 4,
        tab: 'review',
      }),
    ).not.toEqual(
      queryKeys.searchResults({
        keyword: '食堂',
        page: 1,
        pageSize: 20,
        schoolId: 5,
        tab: 'review',
      }),
    );
  });
});
