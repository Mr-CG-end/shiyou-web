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
} from '@/validations/auth';
import { getPhoneCodeLoginErrorAction, getPhoneCodeSendErrorAction } from './auth-error-actions';
import { shouldResetPhoneCodeState } from './auth-phone';
import { useBannedDialog } from './useBannedDialog';
import type { BannedInfo } from './useBannedDialog';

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
  handleCaptchaResolve: () => void;
  handleCaptchaCancel: () => void;
  closeBannedDialog: () => void;
};

export function usePhoneCodeForm(props: {
  agreed: boolean;
  phone: string;
  redirect: string;
  onPhoneChange: (value: string) => void;
}): UsePhoneCodeFormResult {
  const router = useRouter();
  const [code, setCodeState] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [sentPhone, setSentPhone] = useState<string | null>(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const { bannedInfo, showBannedFromError, closeBannedDialog } = useBannedDialog();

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

  useEffect(() => {
    if (!shouldResetPhoneCodeState(sentPhone, props.phone)) {
      return;
    }
    setSentPhone(null);
    setCountdown(0);
    setCodeState('');
    setCodeError(null);
  }, [props.phone, sentPhone]);

  const setPhone = (value: string) => {
    props.onPhoneChange(value);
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
    const action = getPhoneCodeSendErrorAction(error);
    if (action.kind === 'captcha') {
      if (action.message) {
        Toast.show({ content: action.message });
      }
      setCaptchaOpen(true);
    } else if (action.kind === 'field' && action.field === 'phone') {
      setPhoneError(action.message);
    } else if (action.kind === 'banned') {
      showBannedFromError(error);
    } else if (action.kind === 'toast') {
      Toast.show({ content: action.message });
    }
  };

  const sendCodeRequest = async () => {
    const requestedPhone = props.phone;
    setIsSendingCode(true);
    const result = await sendVerificationCode({ phone: requestedPhone });
    setIsSendingCode(false);

    if (result.ok) {
      setSentPhone(requestedPhone);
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
    if (!isValidPhone(props.phone)) {
      setPhoneError(errorCopy.phoneInvalid);
      return;
    }
    setCaptchaOpen(true);
  };

  const handleCaptchaResolve = () => {
    setCaptchaOpen(false);
    // Per docs/design/auth-flow.md: 验证码登录场景下，captcha 通过后自动发送验证码。
    void sendCodeRequest();
  };

  const handleCaptchaCancel = () => {
    setCaptchaOpen(false);
  };

  const handleLoginError = (error: AuthError) => {
    const action = getPhoneCodeLoginErrorAction(error);
    if (action.kind === 'captcha') {
      if (action.message) {
        Toast.show({ content: action.message });
      }
      setCaptchaOpen(true);
    } else if (action.kind === 'field' && action.field === 'code') {
      setCodeError(action.message);
      if (action.resetCountdown) {
        setCountdown(0);
      }
      if (action.clearCode) {
        setCodeState('');
      }
    } else if (action.kind === 'field' && action.field === 'phone') {
      setPhoneError(action.message);
    } else if (action.kind === 'banned') {
      showBannedFromError(error);
    } else if (action.kind === 'toast') {
      Toast.show({ content: action.message });
    }
  };

  const submitLogin = async () => {
    setIsSubmitting(true);
    const result = await loginByCode({ phone: props.phone, code });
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
    if (!isValidPhone(props.phone)) {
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

  const canSendCode = canSendVerificationCode({
    phone: props.phone,
    countdown,
    isSendingCode,
  });
  const canSubmit = canSubmitPhoneCodeLogin({
    phone: props.phone,
    code,
    isSubmitting,
  });

  return {
    phone: props.phone,
    code,
    countdown,
    hasSent: sentPhone !== null,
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
