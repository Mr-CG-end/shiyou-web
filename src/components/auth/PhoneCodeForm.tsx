'use client';

import { Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';

const COUNTDOWN_SECONDS = 60;

export function PhoneCodeForm(props: { agreed: boolean }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [hasSent, setHasSent] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => Math.max(prev - 1, 0));
      }, 1000);
    }
    return () => {
      if (timer !== null) {
        clearInterval(timer);
      }
    };
  }, [countdown]);

  const sendDisabled = countdown > 0 || phone.length === 0;
  const submitDisabled = !props.agreed || phone.length === 0 || code.length === 0;
  const sendCodeLabel = (() => {
    if (countdown > 0) {
      return appCopy.authPage.phoneCodeForm.sendCodeCountdown(countdown);
    }
    if (hasSent) {
      return appCopy.authPage.phoneCodeForm.sendCodeResend;
    }
    return appCopy.authPage.phoneCodeForm.sendCode;
  })();

  const handleSend = () => {
    setCountdown(COUNTDOWN_SECONDS);
    setHasSent(true);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2 text-sm text-sy-primary/80">
        <span aria-hidden="true">✦</span>
        <span>{appCopy.authPage.phoneCodeForm.sectionTitle}</span>
        <span aria-hidden="true">✦</span>
      </div>

      <label className="block">
        <span className="sr-only">{appCopy.authPage.phoneCodeForm.phonePlaceholder}</span>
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
            placeholder={appCopy.authPage.phoneCodeForm.phonePlaceholder}
            type="tel"
            value={phone}
          />
        </span>
      </label>

      <label className="block">
        <span className="sr-only">{appCopy.authPage.phoneCodeForm.codePlaceholder}</span>
        <span className="relative flex items-center">
          <ShieldCheck
            aria-hidden="true"
            className="absolute left-4 size-5 text-sy-primary"
            strokeWidth={1.75}
          />
          <input
            autoComplete="one-time-code"
            className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-32 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus:border-sy-primary focus:outline-none"
            inputMode="numeric"
            onChange={(event) => {
              setCode(event.target.value);
            }}
            placeholder={appCopy.authPage.phoneCodeForm.codePlaceholder}
            type="text"
            value={code}
          />
          <button
            className="absolute right-2 inline-flex h-9 items-center rounded-sy-full px-4 text-xs font-medium text-sy-primary transition-colors hover:bg-sy-primary-light disabled:cursor-not-allowed disabled:text-sy-text-placeholder disabled:hover:bg-transparent"
            disabled={sendDisabled}
            onClick={handleSend}
            type="button"
          >
            {sendCodeLabel}
          </button>
        </span>
      </label>

      <button
        className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
        disabled={submitDisabled}
        type="button"
      >
        {appCopy.authPage.phoneCodeForm.submit}
      </button>

      <p className="text-center text-xs text-sy-text-secondary">
        {appCopy.authPage.phoneCodeForm.autoRegisterNote}
      </p>
    </div>
  );
}
