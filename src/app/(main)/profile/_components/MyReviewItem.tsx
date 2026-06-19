'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ActionSheet, Dialog, Toast } from 'antd-mobile';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { deleteMyReview } from '@/libs/api/profile';
import { syncReviewCachesAfterDelete } from '@/libs/query/review-cache';
import type { ReviewFeedItem } from '@/types/home';
import { HomeReviewCard } from '../../_home/HomeReviewCard';

type MyReviewItemProps = {
  item: ReviewFeedItem;
  onRemove?: (id: string) => void;
};

export function MyReviewItem({ item, onRemove }: MyReviewItemProps) {
  const copy = appCopy.profilePage.reviewsPage;
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    try {
      const confirmed = await Dialog.confirm({
        title: copy.deleteConfirmTitle,
        content: copy.deleteConfirmContent,
        confirmText: copy.deleteConfirmOk,
        cancelText: copy.deleteConfirmCancel,
      });

      if (!confirmed) {
        return;
      }

      setDeleting(true);
      const result = await deleteMyReview(item.id);
      setDeleting(false);

      if (result.ok) {
        await syncReviewCachesAfterDelete(queryClient, item.id);
        Toast.show({ icon: 'success', content: copy.deletedToast });
        onRemove?.(item.id);
      } else {
        Toast.show({ icon: 'fail', content: result.error.message });
      }
    } catch {
      Toast.show({ icon: 'fail', content: copy.deleteErrorToast });
    } finally {
      setDeleting(false);
    }
  };

  const showMoreAction = () => {
    ActionSheet.show({
      actions: [
        {
          text: copy.deleteAction,
          key: 'delete',
          danger: true,
          onClick: handleDelete,
        },
      ],
      cancelText: '取消',
      closeOnAction: true,
    });
  };

  return (
    <HomeReviewCard
      footerExtraAction={
        <button
          className="inline-flex items-center justify-center p-1 text-sy-text-secondary transition-colors hover:text-sy-primary active:scale-95 disabled:opacity-50"
          disabled={deleting}
          onClick={showMoreAction}
          type="button"
        >
          <MoreHorizontal className="size-4" strokeWidth={2} />
        </button>
      }
      item={item}
    />
  );
}
