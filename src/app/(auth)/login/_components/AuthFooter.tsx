import { Check, ShieldCheck, Store } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function AuthFooter(props: { agreed: boolean; onAgreedChange: (agreed: boolean) => void }) {
  return (
    <div className="mt-6 space-y-4">
      <label className="flex items-start gap-2 text-xs leading-5 text-sy-text-secondary">
        <span className="sr-only">{appCopy.authPage.agreementCheckboxLabel}</span>
        <input
          checked={props.agreed}
          className="peer sr-only"
          onChange={(event) => {
            props.onAgreedChange(event.target.checked);
          }}
          type="checkbox"
        />
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sy-full border border-sy-border bg-sy-bg-card transition-colors peer-checked:border-sy-primary peer-checked:bg-sy-primary peer-focus-visible:ring-2 peer-focus-visible:ring-sy-primary/40"
        >
          {props.agreed ? <Check className="size-3 text-white" strokeWidth={3} /> : null}
        </span>
        <span className="flex-1">
          <span>{appCopy.authPage.agreementPrefix}</span>
          <Link
            className="text-sy-primary transition-colors hover:text-sy-primary-hover"
            href="/legal/user-agreement"
          >
            {appCopy.authPage.agreementUserAgreement}
          </Link>
          <Link
            className="text-sy-primary transition-colors hover:text-sy-primary-hover"
            href="/legal/privacy-policy"
          >
            {appCopy.authPage.agreementPrivacyPolicy}
          </Link>
        </span>
      </label>

      <div aria-hidden="true" className="flex items-center gap-3 text-xs text-sy-text-placeholder">
        <span className="h-px flex-1 border-t border-dashed border-sy-border" />
        <span>{appCopy.authPage.divider}</span>
        <span className="h-px flex-1 border-t border-dashed border-sy-border" />
      </div>

      <Link
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sy-full border border-sy-border bg-sy-bg-card text-sm font-medium text-sy-text transition-colors hover:border-sy-primary hover:text-sy-primary"
        href="/"
      >
        <Store aria-hidden="true" className="size-4 text-sy-primary" strokeWidth={1.75} />
        {appCopy.authPage.guestEntry}
      </Link>

      <p className="flex items-center justify-center gap-1.5 text-xs text-sy-text-secondary">
        <ShieldCheck aria-hidden="true" className="size-3.5 text-sy-primary" strokeWidth={1.75} />
        <span>{appCopy.authPage.securityNotice}</span>
      </p>
    </div>
  );
}
