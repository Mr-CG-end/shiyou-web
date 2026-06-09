'use client';

import { Eye, EyeOff, Loader2, Phone, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';
import { AccountBannedDialog } from './AccountBannedDialog';
import { CaptchaDialog } from './CaptchaDialog';
import { usePasswordLoginForm } from './usePasswordLoginForm';

const PHONE_ERROR_ID = 'password-form-phone-error';
const PASSWORD_ERROR_ID = 'password-form-password-error';
export function PasswordLoginForm(props: {
  agreed: boolean;
  phone: string;
  redirect: string;
  onPhoneChange: (value: string) => void;
  onForgotPassword: () => void;
}) {
  const form = usePasswordLoginForm({
    agreed: props.agreed,
    onPhoneChange: props.onPhoneChange,
    phone: props.phone,
    redirect: props.redirect,
  });

  const passwordToggleLabel = form.passwordVisible
    ? appCopy.authPage.passwordForm.hidePassword
    : appCopy.authPage.passwordForm.showPassword;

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
          <span className="sr-only">{appCopy.authPage.passwordForm.phonePlaceholder}</span>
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
              id="password-form-phone"
              inputMode="numeric"
              name="phone"
              onChange={(event) => {
                form.setPhone(event.target.value);
              }}
              placeholder={appCopy.authPage.passwordForm.phonePlaceholder}
              type="tel"
              value={form.phone}
            />
          </span>
        </label>
        <SyFormError id={PHONE_ERROR_ID} message={form.phoneError} />
      </div>

      <div>
        <label className="block">
          <span className="sr-only">{appCopy.authPage.passwordForm.passwordPlaceholder}</span>
          <span className="relative flex items-center">
            <ShieldCheck
              aria-hidden="true"
              className="absolute left-4 size-5 text-sy-primary"
              strokeWidth={1.75}
            />
            <input
              aria-describedby={form.passwordError ? PASSWORD_ERROR_ID : undefined}
              aria-invalid={form.passwordError !== null}
              autoComplete="current-password"
              className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-12 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
              id="password-form-password"
              name="password"
              onChange={(event) => {
                form.setPassword(event.target.value);
              }}
              placeholder={appCopy.authPage.passwordForm.passwordPlaceholder}
              type={form.passwordVisible ? 'text' : 'password'}
              value={form.password}
            />
            <button
              aria-label={passwordToggleLabel}
              aria-pressed={form.passwordVisible}
              className="absolute right-3 inline-flex h-8 w-8 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-sy-primary-light hover:text-sy-primary"
              onClick={form.togglePasswordVisible}
              type="button"
            >
              {form.passwordVisible ? (
                <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.75} />
              ) : (
                <Eye aria-hidden="true" className="size-4" strokeWidth={1.75} />
              )}
            </button>
          </span>
        </label>
        <SyFormError id={PASSWORD_ERROR_ID} message={form.passwordError} />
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
          ? appCopy.authPage.passwordForm.submitting
          : appCopy.authPage.passwordForm.submit}
      </button>

      <p className="flex items-center justify-center gap-2 text-xs text-sy-text-secondary">
        <button
          className="font-medium text-sy-primary transition-colors hover:text-sy-primary-hover"
          onClick={props.onForgotPassword}
          type="button"
        >
          {appCopy.authPage.passwordForm.forgotPassword}
        </button>
        <span aria-hidden="true" className="text-sy-border">
          |
        </span>
        <Link
          className="font-medium text-sy-primary transition-colors hover:text-sy-primary-hover"
          href="/login/recover-account"
        >
          {appCopy.authPage.accountRecovery.entry}
        </Link>
      </p>

      <CaptchaDialog
        onCancel={form.handleCaptchaCancel}
        onResolve={form.handleCaptchaResolve}
        open={form.captchaOpen}
        scene="login_password"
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
