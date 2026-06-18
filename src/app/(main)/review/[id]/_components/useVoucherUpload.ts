'use client';

import { Toast } from 'antd-mobile';
import type { ChangeEvent } from 'react';
import { useRef } from 'react';
import { appCopy } from '@/content/copy';
import { uploadVoucher } from '@/libs/api/publish-review';
import { updateReview } from '@/libs/api/review-detail';

type UseVoucherUploadOptions = {
  reviewId: string;
  onSuccess: () => void;
};

export function useVoucherUpload({ reviewId, onSuccess }: UseVoucherUploadOptions) {
  const copy = appCopy.reviewDetailPage;
  const voucherInputRef = useRef<HTMLInputElement>(null);

  const handleTriggerReupload = () => {
    voucherInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (!files || files.length === 0) {
      return;
    }
    const [file] = files;
    if (!file) {
      return;
    }
    const toastHandler = Toast.show({
      icon: 'loading',
      content: copy.reuploadToasts.uploadingVoucher,
      duration: 0,
    });

    try {
      const uploadResult = await uploadVoucher(file);
      if (!uploadResult.ok) {
        toastHandler.close();
        Toast.show({
          icon: 'fail',
          content: uploadResult.error?.message || copy.reuploadToasts.uploadFailed,
        });
        return;
      }

      const updateResult = await updateReview(reviewId, {
        voucherUrl: uploadResult.data.original_url,
      });
      toastHandler.close();
      if (!updateResult.ok) {
        Toast.show({
          icon: 'fail',
          content: updateResult.error?.message || copy.reuploadToasts.updateFailed,
        });
        return;
      }

      Toast.show({
        icon: 'success',
        content: copy.reuploadToasts.voucherUploaded,
      });
      onSuccess();
    } catch {
      toastHandler.close();
      Toast.show({
        icon: 'fail',
        content: copy.reuploadToasts.updateFailed,
      });
    } finally {
      if (voucherInputRef.current) {
        voucherInputRef.current.value = '';
      }
    }
  };

  return {
    voucherInputRef,
    handleTriggerReupload,
    handleFileChange,
  };
}
