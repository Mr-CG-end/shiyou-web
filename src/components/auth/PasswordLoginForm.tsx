'use client';

import { Eye, EyeOff, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { appCopy } from '@/content/copy';

export function PasswordLoginForm(props: { agreed: boolean; onSwitchToPhoneCode: () => void }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);

  const passwordToggleLabel = passwordVisible
    ? appCopy.authPage.passwordForm.hidePassword
    : appCopy.authPage.passwordForm.showPassword;
  const submitDisabled = !props.agreed || phone.length === 0 || password.length === 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2 text-sm text-sy-primary/80">
        <span aria-hidden="true">✦</span>
        <span>{appCopy.authPage.passwordForm.sectionTitle}</span>
        <span aria-hidden="true">✦</span>
      </div>

      <label className="block">
        <span className="sr-only">{appCopy.authPage.passwordForm.phonePlaceholder}</span>
        <span className="relative flex items-center">
          <Phone
            aria-hidden="true"
            className="absolute left-4 size-5 text-sy-primary"
            strokeWidth={1.75}
          />
          <input
            autoComplete="tel"
            className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-4 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
            inputMode="numeric"
            onChange={(event) => {
              setPhone(event.target.value);
            }}
            placeholder={appCopy.authPage.passwordForm.phonePlaceholder}
            type="tel"
            value={phone}
          />
        </span>
      </label>

      <label className="block">
        <span className="sr-only">{appCopy.authPage.passwordForm.passwordPlaceholder}</span>
        <span className="relative flex items-center">
          <ShieldCheck
            aria-hidden="true"
            className="absolute left-4 size-5 text-sy-primary"
            strokeWidth={1.75}
          />
          <input
            autoComplete="current-password"
            className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-12 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            placeholder={appCopy.authPage.passwordForm.passwordPlaceholder}
            type={passwordVisible ? 'text' : 'password'}
            value={password}
          />
          <button
            aria-label={passwordToggleLabel}
            aria-pressed={passwordVisible}
            className="absolute right-3 inline-flex h-8 w-8 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-sy-primary-light hover:text-sy-primary"
            onClick={() => {
              setPasswordVisible((prev) => !prev);
            }}
            type="button"
          >
            {passwordVisible ? (
              <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.75} />
            ) : (
              <Eye aria-hidden="true" className="size-4" strokeWidth={1.75} />
            )}
          </button>
        </span>
      </label>

      <button
        className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
        disabled={submitDisabled}
        type="button"
      >
        {appCopy.authPage.passwordForm.submit}
      </button>

      <p className="text-center text-xs text-sy-text-secondary">
        <span>{appCopy.authPage.passwordForm.forgotPassword}</span>
        <button
          className="ml-1 font-medium text-sy-primary transition-colors hover:text-sy-primary-hover"
          onClick={props.onSwitchToPhoneCode}
          type="button"
        >
          {appCopy.authPage.passwordForm.forgotPasswordLink}
        </button>
      </p>
    </div>
  );
}
