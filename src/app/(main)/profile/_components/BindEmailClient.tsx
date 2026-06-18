'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import { maskEmail, maskPhone } from '@/libs/account/mask';
import {
  bindEmail,
  getAccountInfo,
  sendEmailCode,
  sendSmsCode,
  verifySmsCode,
} from '@/libs/api/account';
import { isValidEmail } from '@/validations/account';
import { isValidCode, sanitizeCode } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

export function BindEmailClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();

  const { seconds: smsSeconds, start: startSms } = useCountdown();
  const { seconds: emailSeconds, start: startEmail } = useCountdown();
  const mountedRef = useRef(true);

  const [step, setStep] = useState<1 | 2>(1);

  const [oldEmail, setOldEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Step 1: Verify current phone
  const [smsCode, setSmsCode] = useState('');
  const [sendingSms, setSendingSms] = useState(false);
  const [submittingSms, setSubmittingSms] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

  // Step 2: Bind new email
  const [newEmail, setNewEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [submittingEmail, setSubmittingEmail] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setOldEmail(result.data.email);
        setPhone(result.data.phone);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sendSms = async () => {
    if (!phone) {
      return;
    }
    setSendingSms(true);
    const result = await sendSmsCode(phone, 'bind_email');
    if (!mountedRef.current) {
      return;
    }
    setSendingSms(false);
    if (result.ok) {
      startSms(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSendSmsCode = () => {
    if (smsSeconds > 0 || sendingSms) {
      return;
    }
    if (!phone) {
      Toast.show({ icon: 'fail', content: '手机号获取失败' });
      return;
    }
    setCaptchaOpen(true);
  };

  const handleVerifySmsCode = async () => {
    if (!phone) {
      return;
    }
    if (!isValidCode(smsCode)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmittingSms(true);
    const result = await verifySmsCode(phone, smsCode, 'bind_email');
    if (!mountedRef.current) {
      return;
    }
    setSubmittingSms(false);

    if (result.ok) {
      setStep(2);
    } else {
      Toast.show({ icon: 'fail', content: result.error.message });
    }
  };

  const handleSendEmailCode = async () => {
    if (emailSeconds > 0 || sendingEmail) {
      return;
    }
    if (!isValidEmail(newEmail)) {
      Toast.show({ icon: 'fail', content: copy.email.emailInvalid });
      return;
    }
    setSendingEmail(true);
    const result = await sendEmailCode(newEmail, 'bind_email');
    if (!mountedRef.current) {
      return;
    }
    setSendingEmail(false);

    if (result.ok) {
      startEmail(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSubmitEmail = async () => {
    if (!isValidEmail(newEmail)) {
      Toast.show({ icon: 'fail', content: copy.email.emailInvalid });
      return;
    }
    if (!isValidCode(emailCode)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmittingEmail(true);
    const result = await bindEmail({
      phone,
      email: newEmail.trim(),
      code: emailCode,
      ...(oldEmail ? { oldEmail } : {}),
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmittingEmail(false);

    if (result.ok) {
      Toast.show({ icon: 'success', content: copy.email.successToast });
      window.setTimeout(() => {
        if (mountedRef.current) {
          router.back();
        }
      }, 600);
    } else {
      Toast.show({ icon: 'fail', content: result.error.message });
    }
  };

  const smsSendLabel = (() => {
    if (sendingSms) {
      return copy.sending;
    }
    if (smsSeconds > 0) {
      return copy.countdownTemplate(smsSeconds);
    }
    return copy.sendCode;
  })();

  const emailSendLabel = (() => {
    if (sendingEmail) {
      return copy.sending;
    }
    if (emailSeconds > 0) {
      return copy.countdownTemplate(emailSeconds);
    }
    return copy.sendCode;
  })();

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else {
      router.back();
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader onBack={handleBack} title={copy.email.title} />

      {step === 1 ? (
        <section className="animate-in fade-in flex flex-col gap-4 px-4 py-4 duration-300">
          <p className="text-sm leading-6 text-sy-text-secondary">{copy.email.step1Description}</p>

          <div className="flex flex-col gap-1 rounded-sy-lg border border-sy-primary/10 bg-sy-primary/5 p-4">
            <span className="text-[11px] text-sy-text-secondary">
              {copy.email.currentPhoneLabel}
            </span>
            <span className="text-sm font-semibold text-sy-text">
              {phone ? maskPhone(phone) : '加载中...'}
            </span>
          </div>

          <div className="flex gap-2">
            <input
              className={INPUT_CLASS}
              inputMode="numeric"
              onChange={(event) => {
                setSmsCode(sanitizeCode(event.target.value));
              }}
              placeholder={copy.email.smsCodePlaceholder}
              value={smsCode}
            />
            <button
              className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary transition-all active:scale-95 disabled:opacity-50"
              disabled={sendingSms || smsSeconds > 0 || !phone}
              onClick={handleSendSmsCode}
              type="button"
            >
              {smsSendLabel}
            </button>
          </div>

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submittingSms || smsCode.length !== 6 || !phone}
            onClick={() => void handleVerifySmsCode()}
            type="button"
          >
            {submittingSms ? copy.submitting : copy.email.nextAction}
          </button>
        </section>
      ) : (
        <section className="animate-in fade-in slide-in-from-right-4 flex flex-col gap-4 px-4 py-4 duration-300">
          <div className="flex flex-col gap-1 rounded-sy-lg border border-sy-primary/10 bg-sy-primary/5 p-4">
            <span className="text-[11px] text-sy-text-secondary">{copy.email.currentLabel}</span>
            <span className="text-sm font-semibold text-sy-text">
              {oldEmail ? maskEmail(oldEmail) : copy.email.currentUnbound}
            </span>
          </div>

          <input
            className={INPUT_CLASS}
            onChange={(event) => {
              setNewEmail(event.target.value);
            }}
            placeholder={copy.email.newEmailPlaceholder}
            type="email"
            value={newEmail}
          />

          <div className="flex gap-2">
            <input
              className={INPUT_CLASS}
              inputMode="numeric"
              onChange={(event) => {
                setEmailCode(sanitizeCode(event.target.value));
              }}
              placeholder={copy.codePlaceholder}
              value={emailCode}
            />
            <button
              className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary transition-all active:scale-95 disabled:opacity-50"
              disabled={sendingEmail || emailSeconds > 0 || !isValidEmail(newEmail)}
              onClick={() => void handleSendEmailCode()}
              type="button"
            >
              {emailSendLabel}
            </button>
          </div>

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submittingEmail || !isValidEmail(newEmail) || emailCode.length !== 6}
            onClick={() => void handleSubmitEmail()}
            type="button"
          >
            {submittingEmail ? copy.submitting : copy.submit}
          </button>
        </section>
      )}

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpen(false);
        }}
        onResolve={() => {
          setCaptchaOpen(false);
          void sendSms();
        }}
        open={captchaOpen}
        scene="bind_email"
      />
    </div>
  );
}
