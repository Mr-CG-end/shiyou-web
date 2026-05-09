'use client';

import { SyDialog } from '@/components/ui/SyDialog';
import { appCopy } from '@/content/copy';

export function AccountBannedDialog(props: {
  open: boolean;
  reason?: string;
  until?: string;
  onClose: () => void;
}) {
  return (
    <SyDialog
      dismissible={false}
      onClose={props.onClose}
      open={props.open}
      primaryAction={{
        label: appCopy.authPage.bannedDialog.confirm,
        onClick: props.onClose,
        tone: 'danger',
      }}
      title={appCopy.authPage.bannedDialog.title}
    >
      <dl className="space-y-2 text-sm leading-6 text-sy-text">
        {props.reason ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-sy-text-secondary">
              {appCopy.authPage.bannedDialog.reasonLabel}
            </dt>
            <dd className="flex-1">{props.reason}</dd>
          </div>
        ) : null}
        {props.until ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-sy-text-secondary">
              {appCopy.authPage.bannedDialog.untilLabel}
            </dt>
            <dd className="flex-1">{props.until}</dd>
          </div>
        ) : null}
      </dl>
    </SyDialog>
  );
}
