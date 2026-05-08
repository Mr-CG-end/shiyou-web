'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { loginByPassword } from '@/libs/api/auth';
import { setSession } from '@/libs/auth/session';
import type { AuthError } from '@/types/auth';
import {
  canSubmitPasswordLogin,
  isValidPhone,
  passwordSchema,
  sanitizePhone,
} from '@/validations/auth';

const MULTI_FAILURE_THRESHOLD = 2;

type BannedInfo = {
  reason?: string;
  until?: string;
};

const errorCopy = appCopy.authPage.errors;

type UsePasswordLoginFormResult = {
  phone: string;
  password: string;
  passwordVisible: boolean;
  isSubmitting: boolean;
  canSubmit: boolean;
  phoneError: string | null;
  passwordError: string | null;
  captchaOpen: boolean;
  bannedInfo: BannedInfo | null;
  setPhone: (value: string) => void;
  setPassword: (value: string) => void;
  togglePasswordVisible: () => void;
  handleSubmit: () => void;
  handleCaptchaResolve: (token: string) => void;
  handleCaptchaCancel: () => void;
  closeBannedDialog: () => void;
};

export function usePasswordLoginForm(props: {
  agreed: boolean;
  redirect: string;
}): UsePasswordLoginFormResult {
  const router = useRouter();
  const [phone, setPhoneState] = useState('');
  const [password, setPasswordState] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failureCount, setFailureCount] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [bannedInfo, setBannedInfo] = useState<BannedInfo | null>(null);

  const setPhone = (value: string) => {
    setPhoneState(sanitizePhone(value));
    if (phoneError) {
      setPhoneError(null);
    }
  };

  const setPassword = (value: string) => {
    setPasswordState(value);
    if (passwordError) {
      setPasswordError(null);
    }
  };

  const togglePasswordVisible = () => {
    setPasswordVisible((prev) => !prev);
  };

  const handleLoginError = (error: AuthError) => {
    if (error.code === 'captcha_required') {
      setCaptchaOpen(true);
      return;
    }
    if (error.code === 'credentials_invalid') {
      setFailureCount((prev) => prev + 1);
      setPasswordError(errorCopy.passwordInvalid);
      setPasswordState('');
      setCaptchaToken(null);
      return;
    }
    if (error.code === 'password_not_set') {
      Toast.show({ content: errorCopy.passwordInvalid });
      setCaptchaToken(null);
      return;
    }
    if (error.code === 'phone_invalid') {
      setPhoneError(errorCopy.phoneInvalid);
      setCaptchaToken(null);
      return;
    }
    if (error.code === 'account_banned') {
      setBannedInfo({ reason: error.bannedReason, until: error.bannedUntil });
      setCaptchaToken(null);
      return;
    }
    if (error.code === 'network_error') {
      Toast.show({ content: errorCopy.networkError });
      return;
    }
    Toast.show({ content: errorCopy.unknown });
    setCaptchaToken(null);
  };

  const submitLogin = async () => {
    setIsSubmitting(true);
    const result = await loginByPassword({
      phone,
      password,
      captchaToken: captchaToken ?? undefined,
    });
    setIsSubmitting(false);

    if (result.ok) {
      setSession(result.data.session);
      setFailureCount(0);
      setCaptchaToken(null);
      Toast.show({ content: appCopy.authPage.toast.loginSuccess });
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
    if (!passwordSchema.safeParse(password).success) {
      setPasswordError(errorCopy.passwordFormatInvalid);
      return;
    }
    if (!props.agreed) {
      Toast.show({ content: errorCopy.agreementRequired });
      return;
    }
    if (isSubmitting) {
      return;
    }
    if (failureCount >= MULTI_FAILURE_THRESHOLD && captchaToken === null) {
      Toast.show({ content: errorCopy.passwordRetryHint });
    }
    void submitLogin();
  };

  const handleCaptchaResolve = (token: string) => {
    setCaptchaOpen(false);
    setCaptchaToken(token);
    // Per docs/design/auth-flow.md: 密码登录 captcha 通过后不自动提交，由用户主动再次点击。
    Toast.show({ content: appCopy.authPage.captchaDialog.passwordResolvedHint });
  };

  const handleCaptchaCancel = () => {
    setCaptchaOpen(false);
  };

  const closeBannedDialog = () => {
    setBannedInfo(null);
  };

  const canSubmit = canSubmitPasswordLogin({
    phone,
    password,
    agreed: props.agreed,
    isSubmitting,
  });

  return {
    phone,
    password,
    passwordVisible,
    isSubmitting,
    canSubmit,
    phoneError,
    passwordError,
    captchaOpen,
    bannedInfo,
    setPhone,
    setPassword,
    togglePasswordVisible,
    handleSubmit,
    handleCaptchaResolve,
    handleCaptchaCancel,
    closeBannedDialog,
  };
}
