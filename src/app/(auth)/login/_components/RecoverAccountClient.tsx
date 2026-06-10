'use client';

import { Toast } from 'antd-mobile';
import { ArrowLeft, Loader2, Mail, Phone, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';
import { sendEmailCode, verifyEmailCode } from '@/libs/api/account';
import { changePhoneByEmail } from '@/libs/api/auth';
import { isValidEmail } from '@/validations/account';
import {
  canSendRecoverAccountCode,
  canSubmitRecoverAccount,
  isValidCode,
  isValidPhone,
  sanitizeCode,
  sanitizePhone,
} from '@/validations/auth';
import { submitRecoverAccountChange } from './recover-account-submit';

const EMAIL_ERROR_ID = 'recover-account-email-error';
const CODE_ERROR_ID = 'recover-account-code-error';
const PHONE_ERROR_ID = 'recover-account-phone-error';

type RecoveryErrorPresentation = {
  field: 'email' | 'code' | 'phone' | null;
  message: string;
};

function resolveRecoveryError(message: string): RecoveryErrorPresentation {
  const copy = appCopy.authPage.accountRecovery;
  if (message.includes('邮箱') && message.includes('未绑定')) {
    return { field: 'email', message: copy.emailUnbound };
  }
  if (message.includes('手机号') && (message.includes('存在') || message.includes('使用'))) {
    return { field: 'phone', message: copy.phoneUsed };
  }
  if (message.includes('验证码')) {
    return { field: 'code', message };
  }
  return { field: null, message };
}

export function RecoverAccountClient() {
  const copy = appCopy.authPage.accountRecovery;
  const router = useRouter();
  const mountedRef = useRef(true);
  const countdownTimerRef = useRef<number | null>(null);

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [hasSent, setHasSent] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  const startCountdown = (seconds: number) => {
    setCountdown(seconds);
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
    }
    countdownTimerRef.current = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          if (countdownTimerRef.current) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  const handleEmailChange = (value: string) => {
    if (value !== email && hasSent) {
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      setCountdown(0);
      setHasSent(false);
      setCode('');
      setCodeError(null);
    }
    setEmail(value);
    if (emailError) {
      setEmailError(null);
    }
  };

  const handleCodeChange = (value: string) => {
    setCode(sanitizeCode(value));
    if (codeError) {
      setCodeError(null);
    }
  };

  const handlePhoneChange = (value: string) => {
    setNewPhone(sanitizePhone(value));
    if (phoneError) {
      setPhoneError(null);
    }
  };

  const handleSendCode = async () => {
    if (isSendingCode || isSubmitting || countdown > 0) {
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError(copy.emailInvalid);
      return;
    }

    setIsSendingCode(true);
    const result = await sendEmailCode(email.trim(), 'find_phone');
    if (!mountedRef.current) {
      return;
    }
    setIsSendingCode(false);

    if (result.ok) {
      setHasSent(true);
      startCountdown(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
      return;
    }

    const error = resolveRecoveryError(result.error.message);
    if (error.field === 'email') {
      setEmailError(error.message);
      return;
    }
    Toast.show({ icon: 'fail', content: error.message });
  };

  const handleSubmit = async () => {
    if (!isValidEmail(email)) {
      setEmailError(copy.emailInvalid);
      return;
    }
    if (!isValidCode(code)) {
      setCodeError(appCopy.authPage.errors.codeFormatInvalid);
      return;
    }
    if (!isValidPhone(newPhone)) {
      setPhoneError(appCopy.authPage.errors.phoneInvalid);
      return;
    }

    setIsSubmitting(true);
    const result = await submitRecoverAccountChange(
      { email, newPhone, code },
      { changePhoneByEmail, verifyEmailCode },
    );
    if (!mountedRef.current) {
      return;
    }
    setIsSubmitting(false);

    if (result.ok) {
      Toast.show({ icon: 'success', content: copy.successToast });
      window.setTimeout(() => {
        if (mountedRef.current) {
          router.replace('/login?tab=code');
        }
      }, 600);
      return;
    }

    const error = resolveRecoveryError(result.error.message);
    if (error.field === 'email') {
      setEmailError(error.message);
      return;
    }
    if (error.field === 'code') {
      setCodeError(error.message);
      return;
    }
    if (error.field === 'phone') {
      setPhoneError(error.message);
      return;
    }
    Toast.show({ icon: 'fail', content: error.message });
  };

  const sendCodeLabel = (() => {
    if (isSendingCode) {
      return copy.sendingCode;
    }
    if (countdown > 0) {
      return copy.sendCodeCountdown(countdown);
    }
    if (hasSent) {
      return copy.sendCodeResend;
    }
    return copy.sendCode;
  })();

  const canSubmit = canSubmitRecoverAccount({
    email,
    newPhone,
    code,
    isSubmitting,
  });
  const canSendCode = canSendRecoverAccountCode({
    email,
    countdown,
    isSendingCode,
    isSubmitting,
  });

  return (
    <section className="relative -mt-12 flex flex-1 flex-col rounded-t-3xl bg-sy-bg-card px-6 pt-6 pb-[max(env(safe-area-inset-bottom),24px)]">
      <div className="mb-6 flex items-start gap-3">
        <Link
          aria-label={copy.backToLogin}
          className="-mt-1 -ml-3 inline-flex size-11 shrink-0 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-sy-primary-light hover:text-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none"
          href="/login?tab=password"
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </Link>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-sy-text">{copy.title}</h1>
          <p className="text-sm leading-6 text-sy-text-secondary">{copy.description}</p>
        </div>
      </div>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <div>
          <label className="block">
            <span className="sr-only">{copy.emailPlaceholder}</span>
            <span className="relative flex items-center">
              <Mail
                aria-hidden="true"
                className="absolute left-4 size-5 text-sy-primary"
                strokeWidth={1.75}
              />
              <input
                aria-describedby={emailError ? EMAIL_ERROR_ID : undefined}
                aria-invalid={emailError !== null}
                autoComplete="email"
                className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-4 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus-visible:border-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/20 focus-visible:outline-none disabled:bg-sy-bg"
                disabled={isSendingCode || isSubmitting}
                id="recover-account-email"
                name="email"
                onChange={(event) => {
                  handleEmailChange(event.target.value);
                }}
                placeholder={copy.emailPlaceholder}
                type="email"
                value={email}
              />
            </span>
          </label>
          <SyFormError id={EMAIL_ERROR_ID} message={emailError} />
        </div>

        <div>
          <label className="block">
            <span className="sr-only">{copy.codePlaceholder}</span>
            <span className="relative flex items-center">
              <ShieldCheck
                aria-hidden="true"
                className="absolute left-4 size-5 text-sy-primary"
                strokeWidth={1.75}
              />
              <input
                aria-describedby={codeError ? CODE_ERROR_ID : undefined}
                aria-invalid={codeError !== null}
                autoComplete="one-time-code"
                className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-32 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus-visible:border-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/20 focus-visible:outline-none disabled:bg-sy-bg"
                disabled={isSubmitting}
                id="recover-account-code"
                inputMode="numeric"
                name="code"
                onChange={(event) => {
                  handleCodeChange(event.target.value);
                }}
                placeholder={copy.codePlaceholder}
                type="text"
                value={code}
              />
              <button
                className="absolute right-1 inline-flex h-10 items-center gap-1 rounded-sy-full px-4 text-xs font-medium text-sy-primary transition-colors hover:bg-sy-primary-light focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-sy-text-placeholder disabled:hover:bg-transparent"
                disabled={!canSendCode}
                onClick={() => {
                  void handleSendCode();
                }}
                type="button"
              >
                {isSendingCode ? (
                  <Loader2 aria-hidden="true" className="size-3 animate-spin" strokeWidth={2} />
                ) : null}
                {sendCodeLabel}
              </button>
            </span>
          </label>
          <SyFormError id={CODE_ERROR_ID} message={codeError} />
        </div>

        <div>
          <label className="block">
            <span className="sr-only">{copy.newPhonePlaceholder}</span>
            <span className="relative flex items-center">
              <Phone
                aria-hidden="true"
                className="absolute left-4 size-5 text-sy-primary"
                strokeWidth={1.75}
              />
              <input
                aria-describedby={phoneError ? PHONE_ERROR_ID : undefined}
                aria-invalid={phoneError !== null}
                autoComplete="tel"
                className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-4 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus-visible:border-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/20 focus-visible:outline-none disabled:bg-sy-bg"
                disabled={isSubmitting}
                id="recover-account-new-phone"
                inputMode="numeric"
                name="newPhone"
                onChange={(event) => {
                  handlePhoneChange(event.target.value);
                }}
                placeholder={copy.newPhonePlaceholder}
                type="tel"
                value={newPhone}
              />
            </span>
          </label>
          <SyFormError id={PHONE_ERROR_ID} message={phoneError} />
        </div>

        <button
          className="mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
          disabled={!canSubmit}
          type="submit"
        >
          {isSubmitting ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
          ) : null}
          {isSubmitting ? copy.submitting : copy.submit}
        </button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-sy-text-secondary">
        <ShieldCheck aria-hidden="true" className="size-3.5 text-sy-primary" strokeWidth={1.75} />
        <span>{appCopy.authPage.securityNotice}</span>
      </p>
    </section>
  );
}
