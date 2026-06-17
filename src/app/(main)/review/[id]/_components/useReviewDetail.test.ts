import { describe, expect, it } from 'vitest';
import type { ReviewComment } from '@/types/review-detail';
import { updateCommentLike } from './review-comment-state';

const author = {
  id: 'user-1',
  name: '测试用户',
};

function comment(overrides: Partial<ReviewComment>): ReviewComment {
  return {
    id: 'comment-1',
    author,
    content: '评论内容',
    timeAgo: '刚刚',
    likes: 0,
    isLiked: false,
    ...overrides,
  };
}

describe('updateCommentLike', () => {
  it('uses the backend liked state as the source of truth after a comment like request', () => {
    const comments = [comment({ isLiked: true, likes: 1 })];

    expect(updateCommentLike(comments, 'comment-1', true)[0]).toMatchObject({
      isLiked: true,
      likes: 1,
    });
    expect(updateCommentLike(comments, 'comment-1', false)[0]).toMatchObject({
      isLiked: false,
      likes: 0,
    });
  });

  it('updates nested replies and keeps the like count non-negative', () => {
    const comments = [
      comment({
        id: 'parent-1',
        replies: [comment({ id: 'reply-1', isLiked: false, likes: 0 })],
      }),
    ];

    const updated = updateCommentLike(comments, 'reply-1', false);

    expect(updated[0]?.replies?.[0]).toMatchObject({
      id: 'reply-1',
      isLiked: false,
      likes: 0,
    });
  });
});
