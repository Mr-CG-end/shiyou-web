'use client';

import { Loader2, Phone, ShieldCheck } from 'lucide-react';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';
import { AccountBannedDialog } from './AccountBannedDialog';
import { CaptchaDialog } from './CaptchaDialog';
import { usePhoneCodeForm } from './usePhoneCodeForm';

const PHONE_ERROR_ID = 'phone-code-form-phone-error';
const CODE_ERROR_ID = 'phone-code-form-code-error';
export function PhoneCodeForm(props: {
  agreed: boolean;
  phone: string;
  redirect: string;
  onPhoneChange: (value: string) => void;
}) {
  const form = usePhoneCodeForm({
    agreed: props.agreed,
    onPhoneChange: props.onPhoneChange,
    phone: props.phone,
    redirect: props.redirect,
  });

  const sendCodeLabel = (() => {
    if (form.isSendingCode) {
      return appCopy.authPage.phoneCodeForm.sendingCode;
    }
    if (form.countdown > 0) {
      return appCopy.authPage.phoneCodeForm.sendCodeCountdown(form.countdown);
    }
    if (form.hasSent) {
      return appCopy.authPage.phoneCodeForm.sendCodeResend;
    }
    return appCopy.authPage.phoneCodeForm.sendCode;
  })();
  const sendDisabled = !form.canSendCode;

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
    >
      <div>
        <label className="block">
          <span className="sr-only">{appCopy.authPage.phoneCodeForm.phonePlaceholder}</span>
          <span className="relative flex items-center">
            <Phone
              aria-hidden="true"
              className="absolute left-4 size-5 text-sy-primary"
              strokeWidth={1.75}
            />
            <input
              aria-describedby={form.phoneError ? PHONE_ERROR_ID : undefined}
              aria-invalid={form.phoneError !== null}
              autoComplete="tel"
              className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-4 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
              id="phone-code-form-phone"
              inputMode="numeric"
              name="phone"
              onChange={(event) => {
                form.setPhone(event.target.value);
              }}
              placeholder={appCopy.authPage.phoneCodeForm.phonePlaceholder}
              type="tel"
              value={form.phone}
            />
          </span>
        </label>
        <SyFormError id={PHONE_ERROR_ID} message={form.phoneError} />
      </div>

      <div>
        <label className="block">
          <span className="sr-only">{appCopy.authPage.phoneCodeForm.codePlaceholder}</span>
          <span className="relative flex items-center">
            <ShieldCheck
              aria-hidden="true"
              className="absolute left-4 size-5 text-sy-primary"
              strokeWidth={1.75}
            />
            <input
              aria-describedby={form.codeError ? CODE_ERROR_ID : undefined}
              aria-invalid={form.codeError !== null}
              autoComplete="one-time-code"
              className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-32 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
              id="phone-code-form-code"
              inputMode="numeric"
              name="code"
              onChange={(event) => {
                form.setCode(event.target.value);
              }}
              placeholder={appCopy.authPage.phoneCodeForm.codePlaceholder}
              type="text"
              value={form.code}
            />
            <button
              className="absolute right-2 inline-flex h-9 items-center gap-1 rounded-sy-full px-4 text-xs font-medium text-sy-primary transition-colors hover:bg-sy-primary-light disabled:cursor-not-allowed disabled:text-sy-text-placeholder disabled:hover:bg-transparent"
              disabled={sendDisabled}
              onClick={form.handleSendCode}
              type="button"
            >
              {form.isSendingCode ? (
                <Loader2 aria-hidden="true" className="size-3 animate-spin" strokeWidth={2} />
              ) : null}
              {sendCodeLabel}
            </button>
          </span>
        </label>
        <SyFormError id={CODE_ERROR_ID} message={form.codeError} />
      </div>

      <button
        className="mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
        disabled={!form.canSubmit}
        type="submit"
      >
        {form.isSubmitting ? (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
        ) : null}
        {form.isSubmitting
          ? appCopy.authPage.phoneCodeForm.submitting
          : appCopy.authPage.phoneCodeForm.submit}
      </button>

      <p className="text-center text-xs text-sy-text-secondary">
        {appCopy.authPage.phoneCodeForm.autoRegisterNote}
      </p>

      <CaptchaDialog
        onCancel={form.handleCaptchaCancel}
        onResolve={form.handleCaptchaResolve}
        open={form.captchaOpen}
        scene="login_sms"
      />
      <AccountBannedDialog
        onClose={form.closeBannedDialog}
        open={form.bannedInfo !== null}
        reason={form.bannedInfo?.reason}
        until={form.bannedInfo?.until}
      />
    </form>
  );
}
