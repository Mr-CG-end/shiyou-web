'use client';

import { Toast } from 'antd-mobile';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { loginByPassword } from '@/libs/api/auth';
import { setSession } from '@/libs/auth/session';
import type { AuthError } from '@/types/auth';
import { canSubmitPasswordLogin, isValidPhone, passwordSchema } from '@/validations/auth';
import { getPasswordLoginErrorAction } from './auth-error-actions';
import { useBannedDialog } from './useBannedDialog';
import type { BannedInfo } from './useBannedDialog';

const MULTI_FAILURE_THRESHOLD = 2;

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
  handleCaptchaResolve: (token?: string) => void;
  handleCaptchaCancel: () => void;
  closeBannedDialog: () => void;
};

export function usePasswordLoginForm(props: {
  agreed: boolean;
  phone: string;
  redirect: string;
  onPhoneChange: (value: string) => void;
}): UsePasswordLoginFormResult {
  const router = useRouter();
  const [password, setPasswordState] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failureCount, setFailureCount] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const { bannedInfo, showBannedFromError, closeBannedDialog } = useBannedDialog();

  const setPhone = (value: string) => {
    props.onPhoneChange(value);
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
    const action = getPasswordLoginErrorAction(error);
    if (action.clearCaptchaToken) {
      setCaptchaToken(null);
    }
    if (action.kind === 'captcha') {
      if (action.message) {
        Toast.show({ content: action.message });
      }
      setCaptchaOpen(true);
    } else if (action.kind === 'field' && action.field === 'password') {
      if (action.incrementFailureCount) {
        setFailureCount((prev) => prev + 1);
      }
      setPasswordError(action.message);
      if (action.clearPassword) {
        setPasswordState('');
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
    const result = await loginByPassword({
      phone: props.phone,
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
    if (!isValidPhone(props.phone)) {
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

  const handleCaptchaResolve = (token?: string) => {
    setCaptchaOpen(false);
    setCaptchaToken(token ?? 'verified');
    // Per docs/design/auth-flow.md: 密码登录 captcha 通过后不自动提交，由用户主动再次点击。
    Toast.show({ content: appCopy.authPage.captchaDialog.passwordResolvedHint });
  };

  const handleCaptchaCancel = () => {
    setCaptchaOpen(false);
  };

  const canSubmit = canSubmitPasswordLogin({
    phone: props.phone,
    password,
    isSubmitting,
  });

  return {
    phone: props.phone,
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
