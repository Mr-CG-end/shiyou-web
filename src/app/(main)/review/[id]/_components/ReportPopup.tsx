'use client';

import { Popup, Toast } from 'antd-mobile';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { reportReview } from '@/libs/api/review-detail';

const REPORT_OPTION_KEYS = ['falseContent', 'spam', 'abuse', 'inappropriateImg', 'other'] as const;

type ReportPopupProps = {
  visible: boolean;
  onClose: () => void;
  reviewId: string;
};

export function ReportPopup({ visible, onClose, reviewId }: ReportPopupProps) {
  const copy = appCopy.reviewDetailPage;
  const [selectedReportReason, setSelectedReportReason] =
    useState<(typeof REPORT_OPTION_KEYS)[number]>('falseContent');
  const [reportDetail, setReportDetail] = useState('');

  const handleSubmitReport = async () => {
    onClose();
    const reasonIndex = REPORT_OPTION_KEYS.indexOf(selectedReportReason) + 1;
    const result = await reportReview(reviewId, reasonIndex, reportDetail.trim() || undefined);

    if (!result.ok) {
      Toast.show({ content: result.error.message || copy.actionPendingToast });
      return;
    }

    Toast.show({ icon: 'success', content: copy.modals.report.successToast });
    setReportDetail('');
  };

  return (
    <Popup
      bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      closeOnMaskClick
      onMaskClick={onClose}
      position="bottom"
      visible={visible}
    >
      <div className="px-4 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <h2 className="text-center text-[17px] font-bold text-sy-text">
          {copy.modals.report.title}
        </h2>
        <p className="mt-2 text-center text-[13px] text-sy-text-secondary">
          {copy.modals.report.description}
        </p>
        <div className="mt-5 space-y-2">
          {REPORT_OPTION_KEYS.map((key) => {
            const option = copy.modals.report.options[key];
            const selected = selectedReportReason === key;
            return (
              <button
                className={`flex w-full items-start justify-between rounded-sy-lg border px-3 py-3 text-left transition-colors ${
                  selected
                    ? 'border-sy-primary bg-sy-primary-light'
                    : 'border-sy-border bg-sy-bg-card'
                }`}
                key={key}
                onClick={() => {
                  setSelectedReportReason(key);
                }}
                type="button"
              >
                <span>
                  <span className="block text-[14px] font-medium text-sy-text">{option.label}</span>
                  <span className="mt-0.5 block text-[12px] text-sy-text-secondary">
                    {option.desc}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 size-4 rounded-sy-full border ${
                    selected ? 'border-sy-primary bg-sy-primary' : 'border-sy-border'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <textarea
          aria-label={copy.modals.report.supplementTextarea}
          className="mt-4 min-h-20 w-full resize-none rounded-sy-lg border border-sy-border bg-sy-bg-card px-3 py-2 text-[14px] text-sy-text outline-none focus:border-sy-primary"
          maxLength={120}
          onChange={(e) => {
            setReportDetail(e.target.value);
          }}
          placeholder={copy.modals.report.supplementTextarea}
          value={reportDetail}
        />
        <button
          className="mt-4 h-11 w-full rounded-sy-md bg-sy-primary font-medium text-sy-primary-foreground"
          onClick={handleSubmitReport}
          type="button"
        >
          {copy.modals.report.submit}
        </button>
      </div>
    </Popup>
  );
}
