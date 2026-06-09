import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { appCopy } from '@/content/copy';
import { PasswordLoginForm } from './PasswordLoginForm';

vi.mock('./CaptchaDialog', () => ({
  CaptchaDialog: () => null,
}));

vi.mock('./AccountBannedDialog', () => ({
  AccountBannedDialog: () => null,
}));

vi.mock('./usePasswordLoginForm', () => ({
  usePasswordLoginForm: () => ({
    bannedInfo: null,
    canSubmit: false,
    captchaOpen: false,
    closeBannedDialog: vi.fn(),
    handleCaptchaCancel: vi.fn(),
    handleCaptchaResolve: vi.fn(),
    handleSubmit: vi.fn(),
    isSubmitting: false,
    password: '',
    passwordError: null,
    passwordVisible: false,
    phone: '',
    phoneError: null,
    setPassword: vi.fn(),
    setPhone: vi.fn(),
    togglePasswordVisible: vi.fn(),
  }),
}));

describe('PasswordLoginForm helper actions', () => {
  it('renders compact password and account recovery actions', () => {
    const html = renderToStaticMarkup(
      createElement(PasswordLoginForm, {
        agreed: false,
        onForgotPassword: vi.fn(),
        onPhoneChange: vi.fn(),
        phone: '',
        redirect: '/',
      }),
    );

    expect(html).toContain(appCopy.authPage.passwordForm.forgotPassword);
    expect(html).toContain(appCopy.authPage.accountRecovery.entry);
    expect(html).not.toContain('使用验证码登录 / 注册');
  });
});
