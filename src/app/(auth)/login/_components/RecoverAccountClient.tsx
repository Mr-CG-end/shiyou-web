'use client';

import { Toast } from 'antd-mobile';
import { ArrowLeft, Loader2, Mail, Phone, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';
import { sendEmailCode, sendSmsCode, verifyEmailCode } from '@/libs/api/account';
import { changePhoneByEmail } from '@/libs/api/auth';
import { isValidEmail } from '@/validations/account';
import {
  canSendRecoverAccountCode,
  isValidCode,
  isValidPhone,
  sanitizeCode,
  sanitizePhone,
} from '@/validations/auth';
import { submitRecoverAccountStep1, submitRecoverAccountStep2 } from './recover-account-submit';

const EMAIL_ERROR_ID = 'recover-account-email-error';
const CODE_ERROR_ID = 'recover-account-code-error';
const PHONE_ERROR_ID = 'recover-account-phone-error';
const SMS_CODE_ERROR_ID = 'recover-account-sms-code-error';

type RecoveryErrorPresentation = {
  field: 'email' | 'code' | 'phone' | 'smsCode' | null;
  message: string;
};

function resolveRecoveryError(message: string, isStep2: boolean): RecoveryErrorPresentation {
  const copy = appCopy.authPage.accountRecovery;
  if (message.includes('邮箱') && message.includes('未绑定')) {
    return { field: 'email', message: copy.emailUnbound };
  }
  if (message.includes('手机号') && (message.includes('存在') || message.includes('使用'))) {
    return { field: 'phone', message: copy.phoneUsed };
  }
  if (message.includes('验证码')) {
    return { field: isStep2 ? 'smsCode' : 'code', message };
  }
  return { field: null, message };
}

function resolveStepDescription(
  step: 1 | 2,
  firstStepDescription: string,
  secondStepDescription: string,
): string {
  if (step === 1) {
    return firstStepDescription;
  }
  return secondStepDescription;
}

export function RecoverAccountClient() {
  const copy = appCopy.authPage.accountRecovery;
  const router = useRouter();
  const mountedRef = useRef(true);

  // Timers
  const emailTimerRef = useRef<number | null>(null);
  const smsTimerRef = useRef<number | null>(null);

  // Step state
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 state
  const [email, setEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailCodeError, setEmailCodeError] = useState<string | null>(null);
  const [emailCountdown, setEmailCountdown] = useState(0);
  const [hasSentEmail, setHasSentEmail] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isSubmittingStep1, setIsSubmittingStep1] = useState(false);

  // Step 2 state
  const [newPhone, setNewPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [smsCodeError, setSmsCodeError] = useState<string | null>(null);
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [hasSentSms, setHasSentSms] = useState(false);
  const [isSendingSms, setIsSendingSms] = useState(false);
  const [isSubmittingStep2, setIsSubmittingStep2] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (emailTimerRef.current) {
        window.clearInterval(emailTimerRef.current);
      }
      if (smsTimerRef.current) {
        window.clearInterval(smsTimerRef.current);
      }
    };
  }, []);

  const startEmailCountdown = (seconds: number) => {
    setEmailCountdown(seconds);
    if (emailTimerRef.current) {
      window.clearInterval(emailTimerRef.current);
    }
    emailTimerRef.current = window.setInterval(() => {
      setEmailCountdown((current) => {
        if (current <= 1) {
          if (emailTimerRef.current) {
            window.clearInterval(emailTimerRef.current);
            emailTimerRef.current = null;
          }
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  const startSmsCountdown = (seconds: number) => {
    setSmsCountdown(seconds);
    if (smsTimerRef.current) {
      window.clearInterval(smsTimerRef.current);
    }
    smsTimerRef.current = window.setInterval(() => {
      setSmsCountdown((current) => {
        if (current <= 1) {
          if (smsTimerRef.current) {
            window.clearInterval(smsTimerRef.current);
            smsTimerRef.current = null;
          }
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  const handleEmailChange = (value: string) => {
    if (value !== email && hasSentEmail) {
      if (emailTimerRef.current) {
        window.clearInterval(emailTimerRef.current);
        emailTimerRef.current = null;
      }
      setEmailCountdown(0);
      setHasSentEmail(false);
      setEmailCode('');
      setEmailCodeError(null);
    }
    setEmail(value);
    setEmailError(null);
  };

  const handleEmailCodeChange = (value: string) => {
    setEmailCode(sanitizeCode(value));
    setEmailCodeError(null);
  };

  const handlePhoneChange = (value: string) => {
    if (value !== newPhone && hasSentSms) {
      if (smsTimerRef.current) {
        window.clearInterval(smsTimerRef.current);
        smsTimerRef.current = null;
      }
      setSmsCountdown(0);
      setHasSentSms(false);
      setSmsCode('');
      setSmsCodeError(null);
    }
    setNewPhone(sanitizePhone(value));
    setPhoneError(null);
  };

  const handleSmsCodeChange = (value: string) => {
    setSmsCode(sanitizeCode(value));
    setSmsCodeError(null);
  };

  const handleSendEmailCode = async () => {
    if (isSendingEmail || isSubmittingStep1 || emailCountdown > 0) {
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError(copy.emailInvalid);
      return;
    }

    setIsSendingEmail(true);
    const result = await sendEmailCode(email.trim(), 'find_phone');
    if (!mountedRef.current) {
      return;
    }
    setIsSendingEmail(false);

    if (result.ok) {
      setHasSentEmail(true);
      startEmailCountdown(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
      return;
    }

    const error = resolveRecoveryError(result.error.message, false);
    if (error.field === 'email') {
      setEmailError(error.message);
    } else {
      Toast.show({ icon: 'fail', content: error.message });
    }
  };

  const handleSendSmsCode = async () => {
    if (isSendingSms || isSubmittingStep2 || smsCountdown > 0) {
      return;
    }
    if (!isValidPhone(newPhone)) {
      setPhoneError(appCopy.authPage.errors.phoneInvalid);
      return;
    }

    setIsSendingSms(true);
    const result = await sendSmsCode(newPhone, 'change_phone');
    if (!mountedRef.current) {
      return;
    }
    setIsSendingSms(false);

    if (result.ok) {
      setHasSentSms(true);
      startSmsCountdown(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
      return;
    }

    const error = resolveRecoveryError(result.error.message, true);
    if (error.field === 'phone') {
      setPhoneError(error.message);
    } else {
      Toast.show({ icon: 'fail', content: error.message });
    }
  };

  const handleSubmitStep1 = async () => {
    if (!isValidEmail(email)) {
      setEmailError(copy.emailInvalid);
      return;
    }
    if (!isValidCode(emailCode)) {
      setEmailCodeError(appCopy.authPage.errors.codeFormatInvalid);
      return;
    }

    setIsSubmittingStep1(true);
    const result = await submitRecoverAccountStep1(email, emailCode, verifyEmailCode);
    if (!mountedRef.current) {
      return;
    }
    setIsSubmittingStep1(false);

    if (result.ok) {
      setStep(2);
      return;
    }

    const error = resolveRecoveryError(result.error.message, false);
    if (error.field === 'email') {
      setEmailError(error.message);
    } else if (error.field === 'code') {
      setEmailCodeError(error.message);
    } else {
      Toast.show({ icon: 'fail', content: error.message });
    }
  };

  const handleSubmitStep2 = async () => {
    if (!isValidPhone(newPhone)) {
      setPhoneError(appCopy.authPage.errors.phoneInvalid);
      return;
    }
    if (!isValidCode(smsCode)) {
      setSmsCodeError(appCopy.authPage.errors.codeFormatInvalid);
      return;
    }

    setIsSubmittingStep2(true);
    const result = await submitRecoverAccountStep2(
      { email, newPhone, code: smsCode },
      changePhoneByEmail,
    );
    if (!mountedRef.current) {
      return;
    }
    setIsSubmittingStep2(false);

    if (result.ok) {
      Toast.show({ icon: 'success', content: copy.successToast });
      window.setTimeout(() => {
        if (mountedRef.current) {
          router.replace('/login?tab=code');
        }
      }, 600);
      return;
    }

    const error = resolveRecoveryError(result.error.message, true);
    if (error.field === 'phone') {
      setPhoneError(error.message);
    } else if (error.field === 'smsCode') {
      setSmsCodeError(error.message);
    } else {
      Toast.show({ icon: 'fail', content: error.message });
    }
  };

  const emailCodeLabel = (() => {
    if (isSendingEmail) {
      return copy.sendingCode;
    }
    if (emailCountdown > 0) {
      return copy.sendCodeCountdown(emailCountdown);
    }
    if (hasSentEmail) {
      return copy.sendCodeResend;
    }
    return copy.sendCode;
  })();

  const smsCodeLabel = (() => {
    if (isSendingSms) {
      return copy.sendingCode;
    }
    if (smsCountdown > 0) {
      return copy.sendCodeCountdown(smsCountdown);
    }
    if (hasSentSms) {
      return copy.sendCodeResend;
    }
    return copy.sendCode;
  })();

  const canSubmitStep1 = email.trim().length > 0 && isValidCode(emailCode) && !isSubmittingStep1;
  const canSendEmailCode = canSendRecoverAccountCode({
    email,
    countdown: emailCountdown,
    isSendingCode: isSendingEmail,
    isSubmitting: isSubmittingStep1,
  });

  const canSubmitStep2 = newPhone.trim().length > 0 && isValidCode(smsCode) && !isSubmittingStep2;
  const canSendSmsCode =
    isValidPhone(newPhone) && smsCountdown === 0 && !isSendingSms && !isSubmittingStep2;
  const stepDescription = resolveStepDescription(step, copy.description, copy.step2Description);

  return (
    <section className="relative -mt-12 flex flex-1 flex-col rounded-t-3xl bg-sy-bg-card px-6 pt-6 pb-[max(env(safe-area-inset-bottom),24px)]">
      <div className="mb-6 flex items-start gap-3">
        {step === 1 ? (
          <Link
            aria-label={copy.backToLogin}
            className="-mt-1 -ml-3 inline-flex size-11 shrink-0 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-sy-primary-light hover:text-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none"
            href="/login?tab=password"
          >
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </Link>
        ) : (
          <button
            aria-label={copy.backToPreviousStep}
            className="-mt-1 -ml-3 inline-flex size-11 shrink-0 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-sy-primary-light hover:text-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none"
            onClick={() => {
              setStep(1);
            }}
            type="button"
          >
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </button>
        )}
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-sy-text">{copy.title}</h1>
          <p className="text-sm leading-6 text-sy-text-secondary">{stepDescription}</p>
        </div>
      </div>

      {step === 1 ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmitStep1();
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
                  disabled={isSendingEmail || isSubmittingStep1}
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
                  aria-describedby={emailCodeError ? CODE_ERROR_ID : undefined}
                  aria-invalid={emailCodeError !== null}
                  autoComplete="one-time-code"
                  className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-32 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus-visible:border-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/20 focus-visible:outline-none disabled:bg-sy-bg"
                  disabled={isSubmittingStep1}
                  id="recover-account-email-code"
                  inputMode="numeric"
                  name="emailCode"
                  onChange={(event) => {
                    handleEmailCodeChange(event.target.value);
                  }}
                  placeholder={copy.codePlaceholder}
                  type="text"
                  value={emailCode}
                />
                <button
                  className="absolute right-1 inline-flex h-10 items-center gap-1 rounded-sy-full px-4 text-xs font-medium text-sy-primary transition-colors hover:bg-sy-primary-light focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-sy-text-placeholder disabled:hover:bg-transparent"
                  disabled={!canSendEmailCode}
                  onClick={() => void handleSendEmailCode()}
                  type="button"
                >
                  {isSendingEmail ? (
                    <Loader2 aria-hidden="true" className="size-3 animate-spin" strokeWidth={2} />
                  ) : null}
                  {emailCodeLabel}
                </button>
              </span>
            </label>
            <SyFormError id={CODE_ERROR_ID} message={emailCodeError} />
          </div>

          <button
            className="mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
            disabled={!canSubmitStep1}
            type="submit"
          >
            {isSubmittingStep1 ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
            ) : null}
            {copy.nextStep}
          </button>
        </form>
      ) : (
        <form
          className="animate-in fade-in slide-in-from-right-4 space-y-3 duration-300 ease-out"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmitStep2();
          }}
        >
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
                  disabled={isSubmittingStep2}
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

          <div>
            <label className="block">
              <span className="sr-only">{copy.smsCodePlaceholder}</span>
              <span className="relative flex items-center">
                <ShieldCheck
                  aria-hidden="true"
                  className="absolute left-4 size-5 text-sy-primary"
                  strokeWidth={1.75}
                />
                <input
                  aria-describedby={smsCodeError ? SMS_CODE_ERROR_ID : undefined}
                  aria-invalid={smsCodeError !== null}
                  autoComplete="one-time-code"
                  className="h-12 w-full rounded-sy-full border border-sy-border bg-sy-bg-card pr-32 pl-11 text-sm text-sy-text transition-colors placeholder:text-sy-text-placeholder focus-visible:border-sy-primary focus-visible:ring-2 focus-visible:ring-sy-primary/20 focus-visible:outline-none disabled:bg-sy-bg"
                  disabled={isSubmittingStep2}
                  id="recover-account-sms-code"
                  inputMode="numeric"
                  name="smsCode"
                  onChange={(event) => {
                    handleSmsCodeChange(event.target.value);
                  }}
                  placeholder={copy.smsCodePlaceholder}
                  type="text"
                  value={smsCode}
                />
                <button
                  className="absolute right-1 inline-flex h-10 items-center gap-1 rounded-sy-full px-4 text-xs font-medium text-sy-primary transition-colors hover:bg-sy-primary-light focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-sy-text-placeholder disabled:hover:bg-transparent"
                  disabled={!canSendSmsCode}
                  onClick={() => void handleSendSmsCode()}
                  type="button"
                >
                  {isSendingSms ? (
                    <Loader2 aria-hidden="true" className="size-3 animate-spin" strokeWidth={2} />
                  ) : null}
                  {smsCodeLabel}
                </button>
              </span>
            </label>
            <SyFormError id={SMS_CODE_ERROR_ID} message={smsCodeError} />
          </div>

          <button
            className="mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-sy-full bg-sy-primary text-base font-medium text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover focus-visible:ring-2 focus-visible:ring-sy-primary/30 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-sy-primary/40 disabled:hover:bg-sy-primary/40"
            disabled={!canSubmitStep2}
            type="submit"
          >
            {isSubmittingStep2 ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
            ) : null}
            {isSubmittingStep2 ? copy.submitting : copy.submit}
          </button>
        </form>
      )}

      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-sy-text-secondary">
        <ShieldCheck aria-hidden="true" className="size-3.5 text-sy-primary" strokeWidth={1.75} />
        <span>{appCopy.authPage.securityNotice}</span>
      </p>
    </section>
  );
}
