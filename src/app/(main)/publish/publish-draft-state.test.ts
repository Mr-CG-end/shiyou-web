import { describe, expect, it } from 'vitest';
import {
  clearPublishReviewDraft,
  readPublishReviewDraft,
  savePublishReviewDraft,
} from './publish-draft-state';
import { PUBLISH_REVIEW_IMAGE_MAX } from './publish-review-state';

function makeStorage(): Storage {
  const data = new Map<string, string>();

  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe('publish review draft state', () => {
  it('round-trips a valid draft', () => {
    const storage = makeStorage();

    savePublishReviewDraft(storage, {
      content: '这家店整体体验不错，之后还会再来。',
      dishCategoryIds: [3],
      perCapita: '18',
      ratings: { taste: 4, value: 5 },
      storeId: 'shop-1',
      tagIds: [1, 2],
      timestamp: 123,
      uploadedImages: [
        {
          display_url: 'https://img.example.com/display-a.jpg',
          original_url: 'https://img.example.com/original-a.png',
        },
      ],
    });

    expect(readPublishReviewDraft(storage)).toEqual({
      content: '这家店整体体验不错，之后还会再来。',
      dishCategoryIds: [3],
      perCapita: '18',
      ratings: { taste: 4, value: 5 },
      storeId: 'shop-1',
      tagIds: [1, 2],
      timestamp: 123,
      uploadedImages: [
        {
          display_url: 'https://img.example.com/display-a.jpg',
          original_url: 'https://img.example.com/original-a.png',
        },
      ],
    });
  });

  it('migrates legacy uploaded image urls to image assets', () => {
    const storage = makeStorage();
    storage.setItem(
      'sy_publish_review_draft',
      JSON.stringify({
        content: '有效正文',
        dishCategoryIds: [],
        perCapita: '',
        ratings: {},
        storeId: 'shop-1',
        tagIds: [],
        timestamp: 123,
        uploadedImages: ['https://img.example.com/legacy.jpg'],
      }),
    );

    expect(readPublishReviewDraft(storage)?.uploadedImages).toEqual([
      {
        display_url: 'https://img.example.com/legacy.jpg',
        original_url: 'https://img.example.com/legacy.jpg',
      },
    ]);
  });

  it('returns null for malformed JSON', () => {
    const storage = makeStorage();
    storage.setItem('sy_publish_review_draft', '{bad json');

    expect(readPublishReviewDraft(storage)).toBeNull();
  });

  it('filters invalid array items, ratings, and extra uploaded images', () => {
    const storage = makeStorage();
    storage.setItem(
      'sy_publish_review_draft',
      JSON.stringify({
        content: '有效正文',
        dishCategoryIds: [3, 'bad', -1, 1.5, Number.NaN, 4, 4],
        perCapita: '22',
        ratings: {
          env: 4,
          extra: 5,
          price: 3,
          service: 3.5,
          taste: 6,
          value: 3.7,
        },
        storeId: 'shop-1',
        tagIds: [1, 'bad', -1, 1.5, 2, 2],
        timestamp: 456,
        uploadedImages: [
          '',
          '   ',
          'blob:local',
          ['javascript', 'alert(1)'].join(':'),
          '/relative.jpg',
          ...Array.from({ length: PUBLISH_REVIEW_IMAGE_MAX + 2 }, (_, index) => ({
            display_url: `https://img/display-${index}.jpg`,
            original_url: `https://img/original-${index}.png`,
          })),
          9,
        ],
      }),
    );

    expect(readPublishReviewDraft(storage)).toEqual({
      content: '有效正文',
      dishCategoryIds: [3, 4],
      perCapita: '22',
      ratings: { env: 4, service: 3.5 },
      storeId: 'shop-1',
      tagIds: [1, 2],
      timestamp: 456,
      uploadedImages: Array.from({ length: PUBLISH_REVIEW_IMAGE_MAX }, (_, index) => ({
        display_url: `https://img/display-${index}.jpg`,
        original_url: `https://img/original-${index}.png`,
      })),
    });
  });

  it('clears the stored draft', () => {
    const storage = makeStorage();

    savePublishReviewDraft(storage, {
      content: '待清理正文',
      dishCategoryIds: [],
      perCapita: '',
      ratings: {},
      storeId: 'shop-1',
      tagIds: [],
      timestamp: 1,
      uploadedImages: [],
    });
    clearPublishReviewDraft(storage);

    expect(readPublishReviewDraft(storage)).toBeNull();
  });
});
