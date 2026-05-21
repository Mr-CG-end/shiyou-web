'use client';

import { Popup } from 'antd-mobile';
import { LogIn, X } from 'lucide-react';
import { useId } from 'react';

type GuestLoginSheetProps = {
  visible: boolean;
  title: string;
  description: string;
  primaryActionLabel: string;
  secondaryActionLabel: string;
  closeLabel: string;
  triggerSource: string;
  returnTo: string;
  onClose: () => void;
  onPrimaryAction: () => void;
  onSecondaryAction?: () => void;
};

export function GuestLoginSheet({
  visible,
  title,
  description,
  primaryActionLabel,
  secondaryActionLabel,
  closeLabel,
  triggerSource,
  returnTo,
  onClose,
  onPrimaryAction,
  onSecondaryAction = onClose,
}: GuestLoginSheetProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <Popup
      bodyStyle={{
        borderTopLeftRadius: 'var(--sy-radius-xl)',
        borderTopRightRadius: 'var(--sy-radius-xl)',
        overflow: 'hidden',
      }}
      closeOnMaskClick
      onMaskClick={onClose}
      position="bottom"
      visible={visible}
    >
      <section
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        className="relative bg-sy-bg-card px-5 pt-6 pb-[calc(20px+env(safe-area-inset-bottom))]"
        data-return-to={returnTo}
        data-trigger-source={triggerSource}
      >
        <button
          aria-label={closeLabel}
          className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-sy-full text-sy-text-placeholder transition-colors active:bg-sy-primary-light"
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </button>

        <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-sy-full bg-sy-primary-light text-sy-primary">
          <LogIn aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </div>
        <h2 className="text-center text-[17px] font-bold text-sy-text" id={titleId}>
          {title}
        </h2>
        <p
          className="mt-2 text-center text-[13px] leading-6 text-sy-text-secondary"
          id={descriptionId}
        >
          {description}
        </p>

        <div className="mt-5 flex gap-3">
          <button
            className="h-11 flex-1 rounded-sy-full border border-sy-border bg-sy-bg-card text-[14px] font-medium text-sy-text-secondary"
            onClick={onSecondaryAction}
            type="button"
          >
            {secondaryActionLabel}
          </button>
          <button
            className="h-11 flex-1 rounded-sy-full bg-sy-primary text-[14px] font-medium text-sy-primary-foreground transition-colors active:bg-sy-primary-hover"
            onClick={onPrimaryAction}
            type="button"
          >
            {primaryActionLabel}
          </button>
        </div>
      </section>
    </Popup>
  );
}
