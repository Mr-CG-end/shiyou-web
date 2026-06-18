import type { ReviewComment } from '@/types/review-detail';

function getLikeDelta(currentLiked: boolean, nextLiked: boolean): number {
  if (currentLiked === nextLiked) {
    return 0;
  }
  return nextLiked ? 1 : -1;
}

export function updateCommentLike(
  comments: ReviewComment[],
  commentId: string,
  nextLiked?: boolean,
): ReviewComment[] {
  return comments.map((comment) => {
    if (comment.id === commentId) {
      const isLiked = comment.isLiked ?? false;
      const resolvedLiked = nextLiked ?? !isLiked;
      return {
        ...comment,
        isLiked: resolvedLiked,
        likes: Math.max(0, comment.likes + getLikeDelta(isLiked, resolvedLiked)),
      };
    }

    if (comment.replies) {
      return {
        ...comment,
        replies: updateCommentLike(comment.replies, commentId, nextLiked),
      };
    }

    return comment;
  });
}
