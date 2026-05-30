import { describe, expect, it } from 'vitest';
import { addSearchHistoryItem, normalizeSearchHistory, parseSearchHistory } from './search-history';

describe('search history helpers', () => {
  it('normalizes, deduplicates and limits recent search keywords', () => {
    expect(
      normalizeSearchHistory([
        ' 番茄肥牛饭 ',
        '番茄肥牛饭',
        '熊猫炸鸡',
        '',
        1,
        '芝士  奶盖',
        '食堂一楼',
        '食堂二楼',
        '食堂三楼',
        '食堂四楼',
        '食堂五楼',
        '食堂六楼',
        '食堂七楼',
        '食堂八楼',
      ]),
    ).toEqual([
      '番茄肥牛饭',
      '熊猫炸鸡',
      '芝士 奶盖',
      '食堂一楼',
      '食堂二楼',
      '食堂三楼',
      '食堂四楼',
      '食堂五楼',
      '食堂六楼',
      '食堂七楼',
    ]);
  });

  it('adds the newest keyword to the front without duplicating it', () => {
    expect(addSearchHistoryItem(['熊猫炸鸡', '番茄肥牛饭'], '番茄肥牛饭')).toEqual([
      '番茄肥牛饭',
      '熊猫炸鸡',
    ]);
  });

  it('falls back to empty history for malformed persisted values', () => {
    expect(parseSearchHistory('{bad')).toEqual([]);
  });
});
