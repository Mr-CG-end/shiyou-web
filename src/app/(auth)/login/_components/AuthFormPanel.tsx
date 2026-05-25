'use client';

import { useState } from 'react';
import { appCopy } from '@/content/copy';
import { normalizeSharedAuthPhone } from './auth-phone';
import type { AuthTabKey } from './auth-tabs';
import { AuthFooter } from './AuthFooter';
import { PasswordLoginForm } from './PasswordLoginForm';
import { PhoneCodeForm } from './PhoneCodeForm';

const TAB_ID_PREFIX = 'auth-tab';
const TABPANEL_ID = 'auth-tabpanel';

function TabButton(props: {
  active: boolean;
  controls: string;
  id: string;
  label: string;
  onClick: () => void;
}) {
  const baseClass = 'relative pb-2 text-base font-medium transition-colors';
  const stateClass = props.active ? 'text-sy-primary' : 'text-sy-text-secondary hover:text-sy-text';

  return (
    <button
      aria-controls={props.controls}
      aria-selected={props.active}
      className={`${baseClass} ${stateClass}`}
      id={props.id}
      onClick={props.onClick}
      role="tab"
      tabIndex={props.active ? 0 : -1}
      type="button"
    >
      {props.label}
      {props.active ? (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-sy-full bg-sy-primary"
        />
      ) : null}
    </button>
  );
}

export function AuthFormPanel(props: {
  activeTab: AuthTabKey;
  redirect: string;
  showResetPasswordHint: boolean;
  onTabChange: (tab: AuthTabKey) => void;
  onForgotPassword: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const [phone, setPhone] = useState('');

  const handleSwitchToPhoneCode = () => {
    props.onTabChange('phoneCode');
  };

  const handlePhoneChange = (value: string) => {
    setPhone(normalizeSharedAuthPhone(value));
  };

  return (
    <section className="relative -mt-12 flex flex-1 flex-col rounded-t-[28px] bg-sy-bg-card px-6 pt-5 pb-[max(env(safe-area-inset-bottom),20px)]">
      <div className="flex items-center justify-around gap-8 px-2" role="tablist">
        <TabButton
          active={props.activeTab === 'phoneCode'}
          controls={TABPANEL_ID}
          id={`${TAB_ID_PREFIX}-phoneCode`}
          label={appCopy.authPage.tabs.phoneCode}
          onClick={handleSwitchToPhoneCode}
        />
        <TabButton
          active={props.activeTab === 'password'}
          controls={TABPANEL_ID}
          id={`${TAB_ID_PREFIX}-password`}
          label={appCopy.authPage.tabs.password}
          onClick={() => {
            props.onTabChange('password');
          }}
        />
      </div>

      <div
        aria-labelledby={`${TAB_ID_PREFIX}-${props.activeTab}`}
        className="mt-4"
        id={TABPANEL_ID}
        role="tabpanel"
      >
        {props.activeTab === 'phoneCode' ? (
          <>
            {props.showResetPasswordHint ? (
              <p className="mb-3 rounded-sy-md bg-sy-primary-light px-3 py-2 text-center text-xs text-sy-primary">
                {appCopy.authPage.passwordForm.resetPasswordHint}
              </p>
            ) : null}
            <PhoneCodeForm
              agreed={agreed}
              onPhoneChange={handlePhoneChange}
              phone={phone}
              redirect={props.redirect}
            />
          </>
        ) : (
          <PasswordLoginForm
            agreed={agreed}
            onPhoneChange={handlePhoneChange}
            onForgotPassword={props.onForgotPassword}
            phone={phone}
            redirect={props.redirect}
          />
        )}
      </div>

      <AuthFooter agreed={agreed} onAgreedChange={setAgreed} />
    </section>
  );
}
