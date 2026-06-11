'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import { maskPhone } from '@/libs/account/mask';
import { changePhone, getAccountInfo, sendSmsCode, verifySmsCode } from '@/libs/api/account';
import { isValidCode, isValidPhone, sanitizeCode, sanitizePhone } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

export function ChangePhoneClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();

  const { seconds: smsSeconds, start: startSms } = useCountdown();
  const { seconds: newSmsSeconds, start: startNewSms } = useCountdown();

  const mountedRef = useRef(true);

  const [step, setStep] = useState<1 | 2>(1);
  const [oldPhone, setOldPhone] = useState('');

  // Step 1: Verify current phone
  const [smsCode, setSmsCode] = useState('');
  const [sendingSms, setSendingSms] = useState(false);
  const [submittingSms, setSubmittingSms] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

  // Step 2: Bind new phone
  const [newPhone, setNewPhone] = useState('');
  const [newCode, setNewCode] = useState('');
  const [sendingNewSms, setSendingNewSms] = useState(false);
  const [submittingNewPhone, setSubmittingNewPhone] = useState(false);
  const [captchaOpenNew, setCaptchaOpenNew] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setOldPhone(result.data.phone);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sendOldSms = async () => {
    if (!oldPhone) {
      return;
    }
    setSendingSms(true);
    const result = await sendSmsCode(oldPhone, 'change_phone');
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
    if (!oldPhone) {
      Toast.show({ icon: 'fail', content: '手机号获取失败' });
      return;
    }
    setCaptchaOpen(true);
  };

  const handleVerifySmsCode = async () => {
    if (!oldPhone) {
      return;
    }
    if (!isValidCode(smsCode)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmittingSms(true);
    const result = await verifySmsCode(oldPhone, smsCode, 'change_phone');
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

  const sendNewSms = async () => {
    setSendingNewSms(true);
    const result = await sendSmsCode(newPhone, 'change_phone');
    if (!mountedRef.current) {
      return;
    }
    setSendingNewSms(false);
    if (result.ok) {
      startNewSms(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSendNewCode = () => {
    if (newSmsSeconds > 0 || sendingNewSms) {
      return;
    }
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    setCaptchaOpenNew(true);
  };

  const handleSubmitNewPhone = async () => {
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    if (!isValidCode(newCode)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmittingNewPhone(true);
    const result = await changePhone({
      oldPhone,
      newPhone,
      newCode,
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmittingNewPhone(false);

    if (result.ok) {
      Toast.show({ icon: 'success', content: copy.phone.successToast });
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

  const newSmsSendLabel = (() => {
    if (sendingNewSms) {
      return copy.sending;
    }
    if (newSmsSeconds > 0) {
      return copy.countdownTemplate(newSmsSeconds);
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
      <ProfileSubpageHeader onBack={handleBack} title={copy.phone.title} />

      {step === 1 ? (
        <section className="animate-in fade-in flex flex-col gap-4 px-4 py-4 duration-300">
          <p className="text-sm leading-6 text-sy-text-secondary">{copy.phone.step1Description}</p>

          <div className="flex flex-col gap-1 rounded-sy-lg border border-sy-primary/10 bg-sy-primary/5 p-4">
            <span className="text-[11px] text-sy-text-secondary">{copy.phone.currentLabel}</span>
            <span className="text-sm font-semibold text-sy-text">
              {oldPhone ? maskPhone(oldPhone) : '加载中...'}
            </span>
          </div>

          <div className="flex gap-2">
            <input
              className={INPUT_CLASS}
              inputMode="numeric"
              onChange={(event) => {
                setSmsCode(sanitizeCode(event.target.value));
              }}
              placeholder={copy.phone.smsCodePlaceholder}
              value={smsCode}
            />
            <button
              className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary transition-all active:scale-95 disabled:opacity-50"
              disabled={sendingSms || smsSeconds > 0 || !oldPhone}
              onClick={handleSendSmsCode}
              type="button"
            >
              {smsSendLabel}
            </button>
          </div>

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submittingSms || smsCode.length !== 6 || !oldPhone}
            onClick={() => {
              void handleVerifySmsCode();
            }}
            type="button"
          >
            {submittingSms ? copy.submitting : copy.phone.nextAction}
          </button>
        </section>
      ) : (
        <section className="animate-in fade-in slide-in-from-right-4 flex flex-col gap-4 px-4 py-4 duration-300">
          <input
            className={INPUT_CLASS}
            inputMode="numeric"
            onChange={(event) => {
              setNewPhone(sanitizePhone(event.target.value));
            }}
            placeholder={copy.phone.newPhonePlaceholder}
            type="tel"
            value={newPhone}
          />

          <div className="flex gap-2">
            <input
              className={INPUT_CLASS}
              inputMode="numeric"
              onChange={(event) => {
                setNewCode(sanitizeCode(event.target.value));
              }}
              placeholder={copy.codePlaceholder}
              value={newCode}
            />
            <button
              className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary transition-all active:scale-95 disabled:opacity-50"
              disabled={sendingNewSms || newSmsSeconds > 0 || !isValidPhone(newPhone)}
              onClick={handleSendNewCode}
              type="button"
            >
              {newSmsSendLabel}
            </button>
          </div>

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submittingNewPhone || !isValidPhone(newPhone) || newCode.length !== 6}
            onClick={() => {
              void handleSubmitNewPhone();
            }}
            type="button"
          >
            {submittingNewPhone ? copy.submitting : copy.submit}
          </button>
        </section>
      )}

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpen(false);
        }}
        onResolve={() => {
          setCaptchaOpen(false);
          void sendOldSms();
        }}
        open={captchaOpen}
        scene="change_phone"
      />

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpenNew(false);
        }}
        onResolve={() => {
          setCaptchaOpenNew(false);
          void sendNewSms();
        }}
        open={captchaOpenNew}
        scene="change_phone"
      />
    </div>
  );
}
