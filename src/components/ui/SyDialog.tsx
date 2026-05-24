'use client';

import { Loader2 } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useId, useRef } from 'react';

function noopCleanup(): void {
  /* no-op cleanup used when the dialog ref is not yet attached */
}

type Action = {
  label: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
};

type PrimaryAction = Action & { tone?: 'primary' | 'danger' };

export function SyDialog(props: {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  primaryAction?: PrimaryAction;
  secondaryAction?: Action;
  dismissible?: boolean;
  panelStyle?: CSSProperties;
}) {
  const { open, onClose } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const dismissible = props.dismissible ?? true;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return noopCleanup;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    const handleClose = () => {
      if (open) {
        onClose();
      }
    };
    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [open, onClose]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (!dismissible) {
      return;
    }
    if (event.target === dialogRef.current) {
      props.onClose();
    }
  };

  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    if (!dismissible) {
      event.preventDefault();
    }
  };

  const handleBackdropKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (!dismissible) {
      return;
    }
    if (event.key === 'Escape') {
      props.onClose();
    }
  };

  const primaryToneClass =
    props.primaryAction?.tone === 'danger'
      ? 'bg-sy-error text-white hover:bg-sy-error/90 disabled:bg-sy-error/40'
      : 'bg-sy-primary text-sy-primary-foreground hover:bg-sy-primary-hover disabled:bg-sy-primary/40';

  return (
    <dialog
      aria-label={props.title ? undefined : props.ariaLabel}
      aria-describedby={props.description ? descriptionId : undefined}
      aria-labelledby={props.title ? titleId : undefined}
      className="sy-dialog m-auto w-[calc(100vw-48px)] max-w-[320px] rounded-[24px] bg-sy-bg-card p-6 text-sy-text shadow-sy-lg"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      onKeyDown={handleBackdropKeyDown}
      ref={dialogRef}
      style={props.panelStyle}
    >
      <div className="space-y-3">
        {props.title ? (
          <h2 className="text-base font-semibold text-sy-text" id={titleId}>
            {props.title}
          </h2>
        ) : null}
        {props.description ? (
          <p className="text-sm leading-6 text-sy-text-secondary" id={descriptionId}>
            {props.description}
          </p>
        ) : null}
        {props.children}
      </div>

      {props.primaryAction || props.secondaryAction ? (
        <div className="mt-6 space-y-2.5">
          {props.primaryAction ? (
            <button
              className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sy-full text-sm font-medium transition-colors disabled:cursor-not-allowed ${primaryToneClass}`}
              disabled={
                (props.primaryAction.disabled ?? false) || (props.primaryAction.loading ?? false)
              }
              onClick={props.primaryAction.onClick}
              type="button"
            >
              {props.primaryAction.loading ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
              ) : null}
              {props.primaryAction.label}
            </button>
          ) : null}
          {props.secondaryAction ? (
            <button
              className="inline-flex h-11 w-full items-center justify-center rounded-sy-full border border-sy-border bg-sy-bg-card text-sm font-medium text-sy-text transition-colors hover:border-sy-text-secondary hover:text-sy-text"
              onClick={props.secondaryAction.onClick}
              type="button"
            >
              {props.secondaryAction.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
