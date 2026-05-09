'use client';

import { useEffect, useState } from 'react';
import { SyDialog } from '@/components/ui/SyDialog';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';

export function CaptchaDialog(props: {
  open: boolean;
  onResolve: (token: string) => void;
  onCancel: () => void;
}) {
  const [failureMessage, setFailureMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!props.open) {
      setFailureMessage(null);
    }
  }, [props.open]);

  const handleVerify = () => {
    setFailureMessage(null);
    props.onResolve(`mock.captcha.${Date.now().toString(36)}`);
  };

  const handleSimulateFailure = () => {
    setFailureMessage(appCopy.authPage.captchaDialog.failureMessage);
  };

  return (
    <SyDialog
      onClose={props.onCancel}
      open={props.open}
      primaryAction={{ label: appCopy.authPage.captchaDialog.verify, onClick: handleVerify }}
      secondaryAction={{
        label: appCopy.authPage.captchaDialog.cancel,
        onClick: props.onCancel,
      }}
      title={appCopy.authPage.captchaDialog.title}
    >
      <p className="text-sm leading-6 text-sy-text-secondary">
        {appCopy.authPage.captchaDialog.description}
      </p>
      <div className="rounded-sy-lg border border-dashed border-sy-border bg-sy-primary-light/30 px-4 py-6 text-center text-xs text-sy-text-secondary">
        {appCopy.authPage.captchaDialog.placeholderHint}
      </div>
      <button
        className="text-xs text-sy-text-secondary underline-offset-2 hover:text-sy-error hover:underline"
        onClick={handleSimulateFailure}
        type="button"
      >
        {appCopy.authPage.captchaDialog.fail}
      </button>
      <SyFormError message={failureMessage} />
    </SyDialog>
  );
}
