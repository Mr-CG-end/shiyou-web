'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CaptchaDialog } from '@/app/(auth)/login/_components/CaptchaDialog';
import { appCopy } from '@/content/copy';
import {
  changePassword,
  getAccountInfo,
  logout,
  sendEmailCode,
  sendSmsCode,
  verifyEmailCode,
  verifySmsCode,
} from '@/libs/api/account';
import { setExplicitLogoutFlag } from '@/libs/auth/session';
import { isValidCode, passwordSchema, sanitizeCode } from '@/validations/auth';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';
import { useCountdown } from './useCountdown';

const INPUT_CLASS =
  'h-11 w-full rounded-sy-md border border-sy-border bg-sy-bg-card px-3 text-sm text-sy-text outline-none focus-visible:border-sy-primary';

type Channel = 'phone' | 'email';

export function ChangePasswordClient() {
  const copy = appCopy.profilePage.securityForms;
  const router = useRouter();
  const { seconds, start } = useCountdown();
  const mountedRef = useRef(true);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [channel, setChannel] = useState<Channel>('phone');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    mountedRef.current = true;
    async function load() {
      const result = await getAccountInfo();
      if (mountedRef.current && result.ok) {
        setPhone(result.data.phone);
        setEmail(result.data.email);
      }
    }
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const hasEmail = email.length > 0;

  const sendSms = async () => {
    setSending(true);
    const result = await sendSmsCode(phone, 'reset_pwd');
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

  const handleSendCode = async () => {
    if (seconds > 0 || sending) {
      return;
    }
    if (channel === 'phone') {
      setCaptchaOpen(true);
      return;
    }
    setSending(true);
    const result = await sendEmailCode(email, 'reset_pwd');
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

  const handleVerifyIdentity = async () => {
    if (!isValidCode(code)) {
      Toast.show({ icon: 'fail', content: copy.codeInvalid });
      return;
    }
    setSubmitting(true);
    const verify =
      channel === 'phone'
        ? await verifySmsCode(phone, code, 'reset_pwd')
        : await verifyEmailCode(email, code, 'reset_pwd');
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);
    if (!verify.ok) {
      Toast.show({ icon: 'fail', content: verify.error.message });
      return;
    }
    setStep(2);
  };

  const handleUpdatePassword = async () => {
    if (!passwordSchema.safeParse(newPassword).success) {
      Toast.show({ icon: 'fail', content: copy.password.passwordInvalid });
      return;
    }
    if (newPassword !== confirmPassword) {
      Toast.show({ icon: 'fail', content: copy.password.passwordMismatch });
      return;
    }
    setSubmitting(true);
    const result = await changePassword({
      newPassword,
      confirmPassword,
      ...(channel === 'phone' ? { phone } : { email }),
    });
    if (!mountedRef.current) {
      return;
    }
    setSubmitting(false);
    if (!result.ok) {
      Toast.show({ icon: 'fail', content: result.error.message });
      return;
    }
    setExplicitLogoutFlag();
    await logout();
    if (!mountedRef.current) {
      return;
    }
    Toast.show({ icon: 'success', content: copy.password.successToast });
    window.setTimeout(() => {
      if (mountedRef.current) {
        router.replace('/login');
      }
    }, 600);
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

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else {
      router.back();
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader onBack={handleBack} title={copy.password.title} />

      {step === 1 ? (
        <section className="animate-in fade-in flex flex-col gap-4 px-4 py-4 duration-300">
          <div className="flex gap-2">
            <button
              className={`h-9 flex-1 rounded-sy-full text-sm font-medium transition-colors ${channel === 'phone' ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm' : 'border border-sy-border/50 bg-sy-bg-card text-sy-text-secondary'}`}
              onClick={() => {
                setChannel('phone');
                setCode('');
              }}
              type="button"
            >
              {copy.channelPhone}
            </button>
            <button
              className={`h-9 flex-1 rounded-sy-full text-sm font-medium transition-colors disabled:opacity-50 ${channel === 'email' ? 'bg-sy-primary text-sy-primary-foreground shadow-sy-sm' : 'border border-sy-border/50 bg-sy-bg-card text-sy-text-secondary'}`}
              disabled={!hasEmail}
              onClick={() => {
                setChannel('email');
                setCode('');
              }}
              type="button"
            >
              {copy.channelEmail}
            </button>
          </div>
          {hasEmail ? null : (
            <p className="px-1 text-xs text-sy-text-placeholder">{copy.password.noEmailHint}</p>
          )}

          <div className="mt-2 flex gap-2">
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
              disabled={sending || seconds > 0}
              onClick={() => {
                void handleSendCode();
              }}
              type="button"
            >
              {sendLabel}
            </button>
          </div>

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submitting || code.length !== 6}
            onClick={() => {
              void handleVerifyIdentity();
            }}
            type="button"
          >
            {submitting ? copy.submitting : copy.email.nextAction}
          </button>
        </section>
      ) : (
        <section className="animate-in fade-in slide-in-from-right-4 flex flex-col gap-4 px-4 py-4 duration-300">
          <input
            className={INPUT_CLASS}
            onChange={(event) => {
              setNewPassword(event.target.value);
            }}
            placeholder={copy.password.newPasswordPlaceholder}
            type="password"
            value={newPassword}
          />
          <input
            className={INPUT_CLASS}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
            }}
            placeholder={copy.password.confirmPasswordPlaceholder}
            type="password"
            value={confirmPassword}
          />

          <button
            className="mt-4 h-11 rounded-sy-full bg-sy-primary text-sm font-semibold text-sy-primary-foreground shadow-sy-sm transition-colors hover:bg-sy-primary-hover active:scale-[0.98] disabled:opacity-50"
            disabled={submitting || newPassword.length < 6 || confirmPassword.length < 6}
            onClick={() => {
              void handleUpdatePassword();
            }}
            type="button"
          >
            {submitting ? copy.submitting : copy.submit}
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
        scene="reset_pwd"
      />
    </div>
  );
}
