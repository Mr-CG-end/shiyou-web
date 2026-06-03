'use client';

import { Dialog, Toast } from 'antd-mobile';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { deleteMyReview } from '@/libs/api/profile';
import type { ReviewFeedItem } from '@/types/home';
import { HomeReviewCard } from '../../_home/HomeReviewCard';

type MyReviewItemProps = {
  item: ReviewFeedItem;
  onRemove?: (id: string) => void;
};

export function MyReviewItem({ item, onRemove }: MyReviewItemProps) {
  const copy = appCopy.profilePage.reviewsPage;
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
        Toast.show({ icon: 'success', content: copy.deletedToast });
        onRemove?.(item.id);
      } else {
        Toast.show({ icon: 'fail', content: result.error.message });
      }
    } catch {
      setDeleting(false);
    }
  };

  return (
    <div className="group relative">
      <HomeReviewCard item={item} />
      <button
        className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-sy-full border border-sy-border/30 bg-white/90 px-2.5 py-1 text-xs text-sy-error shadow-sy-sm transition-all hover:opacity-80 active:scale-95"
        disabled={deleting}
        onClick={handleDelete}
        type="button"
      >
        <Trash2 className="size-3.5" strokeWidth={2} />
        {copy.deleteAction}
      </button>
    </div>
  );
}
