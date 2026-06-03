'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import { maskPhone } from '@/libs/account/mask';
import { changePhone, getAccountInfo, sendSmsCode } from '@/libs/api/account';
import { isValidCode, isValidPhone, sanitizeCode, sanitizePhone } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

export function ChangePhoneClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();
  const { seconds, start } = useCountdown();
  const mountedRef = useRef(true);

  const [oldPhone, setOldPhone] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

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

  const sendSms = async () => {
    setSending(true);
    const result = await sendSmsCode(newPhone, 'change_phone');
    if (!mountedRef.current) {
      return;
    }
    setSending(false);
    if (result.ok) {
      start(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
    } else {
      Toast.show({ content: result.error.message });
    }
  };

  const handleSendCode = () => {
    if (seconds > 0 || sending) {
      return;
    }
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    setCaptchaOpen(true);
  };

  const handleSubmit = async () => {
    if (!isValidPhone(newPhone)) {
      Toast.show({ icon: 'fail', content: copy.phone.phoneInvalid });
      return;
    }
    if (!isValidCode(code)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmitting(true);
    const result = await changePhone({
      oldPhone,
      newPhone,
      newCode: code,
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);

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

  const sendLabel = (() => {
    if (sending) {
      return copy.sending;
    }
    if (seconds > 0) {
      return copy.countdownTemplate(seconds);
    }
    return copy.sendCode;
  })();

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={copy.phone.title} />
      <section className="flex flex-col gap-4 px-4 py-4">
        {oldPhone ? (
          <div className="flex flex-col gap-1 rounded-sy-lg border border-sy-primary/10 bg-sy-primary/5 p-4">
            <span className="text-[11px] text-sy-text-secondary">{copy.phone.currentLabel}</span>
            <span className="text-sm font-semibold text-sy-text">{maskPhone(oldPhone)}</span>
          </div>
        ) : null}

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
              setCode(sanitizeCode(event.target.value));
            }}
            placeholder={copy.codePlaceholder}
            value={code}
          />
          <button
            className="h-11 shrink-0 rounded-sy-md bg-sy-primary-light px-4 text-sm font-medium text-sy-primary transition-all active:scale-95 disabled:opacity-50"
            disabled={sending || seconds > 0 || !isValidPhone(newPhone)}
            onClick={handleSendCode}
            type="button"
          >
            {sendLabel}
          </button>
        </div>

        <button
          className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
          disabled={submitting || !isValidPhone(newPhone) || code.length !== 6}
          onClick={() => {
            void handleSubmit();
          }}
          type="button"
        >
          {submitting ? copy.submitting : copy.submit}
        </button>
      </section>

      <CaptchaDialog
        onCancel={() => {
          setCaptchaOpen(false);
        }}
        onResolve={() => {
          setCaptchaOpen(false);
          void sendSms();
        }}
        open={captchaOpen}
        scene="change_phone"
      />
    </div>
  );
}
