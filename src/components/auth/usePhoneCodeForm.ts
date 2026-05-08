'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { appCopy } from '@/content/copy';
import { loginByCode, sendVerificationCode } from '@/libs/api/auth';
import { setSession } from '@/libs/auth/session';
import type { AuthError } from '@/types/auth';
import {
  canSendVerificationCode,
  canSubmitPhoneCodeLogin,
  isValidCode,
  isValidPhone,
  sanitizeCode,
  sanitizePhone,
} from '@/validations/auth';

type BannedInfo = {
  reason?: string;
  until?: string;
};

const errorCopy = appCopy.authPage.errors;

function noopCleanup(): void {
  /* no-op cleanup used when the countdown effect has nothing to teardown */
}

type UsePhoneCodeFormResult = {
  phone: string;
  code: string;
  countdown: number;
  hasSent: boolean;
  isSendingCode: boolean;
  isSubmitting: boolean;
  canSubmit: boolean;
  canSendCode: boolean;
  phoneError: string | null;
  codeError: string | null;
  captchaOpen: boolean;
  bannedInfo: BannedInfo | null;
  setPhone: (value: string) => void;
  setCode: (value: string) => void;
  handleSendCode: () => void;
  handleSubmit: () => void;
  handleCaptchaResolve: (token: string) => void;
  handleCaptchaCancel: () => void;
  closeBannedDialog: () => void;
};

export function usePhoneCodeForm(props: {
  agreed: boolean;
  redirect: string;
}): UsePhoneCodeFormResult {
  const router = useRouter();
  const [phone, setPhoneState] = useState('');
  const [code, setCodeState] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [hasSent, setHasSent] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [bannedInfo, setBannedInfo] = useState<BannedInfo | null>(null);

  useEffect(() => {
    if (countdown <= 0) {
      return noopCleanup;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [countdown]);

  const setPhone = (value: string) => {
    setPhoneState(sanitizePhone(value));
    if (phoneError) {
      setPhoneError(null);
    }
  };

  const setCode = (value: string) => {
    setCodeState(sanitizeCode(value));
    if (codeError) {
      setCodeError(null);
    }
  };

  const handleSendCodeError = (error: AuthError) => {
    if (error.code === 'captcha_required') {
      setCaptchaOpen(true);
      return;
    }
    if (error.code === 'rate_limited') {
      Toast.show({ content: errorCopy.rateLimited });
      return;
    }
    if (error.code === 'phone_invalid') {
      setPhoneError(errorCopy.phoneInvalid);
      return;
    }
    if (error.code === 'account_banned') {
      setBannedInfo({ reason: error.bannedReason, until: error.bannedUntil });
      return;
    }
    if (error.code === 'network_error') {
      Toast.show({ content: errorCopy.networkError });
      return;
    }
    Toast.show({ content: errorCopy.sendCodeFailed });
  };

  const sendCodeRequest = async (captchaToken?: string) => {
    setIsSendingCode(true);
    const result = await sendVerificationCode({ phone, captchaToken });
    setIsSendingCode(false);

    if (result.ok) {
      setHasSent(true);
      setCountdown(result.data.cooldownSeconds);
      Toast.show({ content: appCopy.authPage.toast.codeSent });
      return;
    }

    handleSendCodeError(result.error);
  };

  const handleSendCode = () => {
    if (countdown > 0 || isSendingCode) {
      return;
    }
    void sendCodeRequest();
  };

  const handleCaptchaResolve = (token: string) => {
    setCaptchaOpen(false);
    // Per docs/design/auth-flow.md: 验证码登录场景下，captcha 通过后自动发送验证码。
    void sendCodeRequest(token);
  };

  const handleCaptchaCancel = () => {
    setCaptchaOpen(false);
  };

  const handleLoginError = (error: AuthError) => {
    if (error.code === 'code_expired') {
      setCodeError(errorCopy.codeExpired);
      setCountdown(0);
      setCodeState('');
      return;
    }
    if (error.code === 'code_invalid') {
      setCodeError(errorCopy.codeInvalid);
      setCodeState('');
      return;
    }
    if (error.code === 'phone_invalid') {
      setPhoneError(errorCopy.phoneInvalid);
      return;
    }
    if (error.code === 'account_banned') {
      setBannedInfo({ reason: error.bannedReason, until: error.bannedUntil });
      return;
    }
    if (error.code === 'network_error') {
      Toast.show({ content: errorCopy.networkError });
      return;
    }
    Toast.show({ content: errorCopy.unknown });
  };

  const submitLogin = async () => {
    setIsSubmitting(true);
    const result = await loginByCode({ phone, code });
    setIsSubmitting(false);

    if (result.ok) {
      setSession(result.data.session);
      Toast.show({
        content: result.data.isNewUser
          ? appCopy.authPage.toast.registerSuccess
          : appCopy.authPage.toast.loginSuccess,
      });
      router.replace(props.redirect);
      return;
    }

    handleLoginError(result.error);
  };

  const handleSubmit = () => {
    if (!isValidPhone(phone)) {
      setPhoneError(errorCopy.phoneInvalid);
      return;
    }
    if (!isValidCode(code)) {
      setCodeError(errorCopy.codeFormatInvalid);
      return;
    }
    if (!props.agreed) {
      Toast.show({ content: errorCopy.agreementRequired });
      return;
    }
    if (isSubmitting) {
      return;
    }
    void submitLogin();
  };

  const closeBannedDialog = () => {
    setBannedInfo(null);
  };

  const canSendCode = canSendVerificationCode({ phone, countdown, isSendingCode });
  const canSubmit = canSubmitPhoneCodeLogin({
    phone,
    code,
    agreed: props.agreed,
    isSubmitting,
  });

  return {
    phone,
    code,
    countdown,
    hasSent,
    isSendingCode,
    isSubmitting,
    canSubmit,
    canSendCode,
    phoneError,
    codeError,
    captchaOpen,
    bannedInfo,
    setPhone,
    setCode,
    handleSendCode,
    handleSubmit,
    handleCaptchaResolve,
    handleCaptchaCancel,
    closeBannedDialog,
  };
}
