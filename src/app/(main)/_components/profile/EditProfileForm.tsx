'use client';

import { Dialog, Toast } from 'antd-mobile';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { profileMockAvatarOptions, profileMockUser } from '@/content/mock/profile';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 20;
const BIO_MAX = 150;
const CITY_MAX = 20;
// 允许中文 / 英文 / 数字 / 下划线 / 短横线
const NICKNAME_ALLOWED_RE = /^[\u4E00-\u9FA5A-Za-z0-9_-]+$/u;

type FormErrors = {
  nickname?: string;
  bio?: string;
  city?: string;
};

type ValidationCopy = typeof appCopy.profilePage.editPage.validation;

function getNicknameError(value: string, validation: ValidationCopy): string | undefined {
  const trimmed = value.trim();
  let error: string | undefined;
  if (trimmed.length === 0) {
    error = validation.nicknameRequired;
  } else if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
    error = validation.nicknameLength;
  } else if (!NICKNAME_ALLOWED_RE.test(trimmed)) {
    error = validation.nicknameForbiddenChar;
  }
  return error;
}

export function EditProfileForm() {
  const router = useRouter();
  const editCopy = appCopy.profilePage.editPage;
  const subpagesCopy = appCopy.profilePage.subpages;

  const [avatar, setAvatar] = useState(profileMockUser.avatar);
  const [nickname, setNickname] = useState(profileMockUser.nickname);
  const [bio, setBio] = useState(profileMockUser.bio);
  const [city, setCity] = useState(profileMockUser.city);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // 卸载或第二次保存前清理保存延时回调，避免组件卸载后仍触发 setSaving / Toast / router.back。
  const saveTimersRef = useRef<number[]>([]);
  // 标记组件挂载状态，Dialog.confirm 异步等待中若组件卸载则不再 setState。
  const mountedRef = useRef(true);
  // 防止脏态返回时连点按钮触发多个 Dialog 叠加。
  const discardDialogPendingRef = useRef(false);

  useEffect(
    () => () => {
      mountedRef.current = false;
      for (const id of saveTimersRef.current) {
        window.clearTimeout(id);
      }
      saveTimersRef.current = [];
    },
    [],
  );

  const isDirty =
    avatar !== profileMockUser.avatar ||
    nickname !== profileMockUser.nickname ||
    bio !== profileMockUser.bio ||
    city !== profileMockUser.city;

  const handleCycleAvatar = () => {
    if (profileMockAvatarOptions.length === 0) {
      return;
    }
    const currentIndex = profileMockAvatarOptions.indexOf(avatar);
    const nextIndex = (currentIndex + 1) % profileMockAvatarOptions.length;
    const nextAvatar = profileMockAvatarOptions[nextIndex];
    if (nextAvatar) {
      setAvatar(nextAvatar);
    }
  };

  const validateAll = (): FormErrors => {
    const next: FormErrors = {};
    const nicknameError = getNicknameError(nickname, editCopy.validation);
    if (nicknameError) {
      next.nickname = nicknameError;
    }
    if (bio.length > BIO_MAX) {
      next.bio = editCopy.validation.bioMax;
    }
    if (city.length > CITY_MAX) {
      next.city = editCopy.validation.cityMax;
    }
    return next;
  };

  const handleSave = () => {
    const nextErrors = validateAll();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstError = nextErrors.nickname ?? nextErrors.bio ?? nextErrors.city;
      Toast.show({ icon: 'fail', content: firstError ?? '' });
      return;
    }
    setSaving(true);
    // mock 保存：模拟一次小延时，实际不写回模块级 mock，避免污染全局状态
    const finishTimer = window.setTimeout(() => {
      if (!mountedRef.current) {
        return;
      }
      setSaving(false);
      Toast.show({ icon: 'success', content: editCopy.savedToast });
      const navTimer = window.setTimeout(() => {
        if (!mountedRef.current) {
          return;
        }
        router.back();
      }, 600);
      saveTimersRef.current.push(navTimer);
    }, 400);
    saveTimersRef.current.push(finishTimer);
  };

  const handleBack = async () => {
    if (!isDirty) {
      router.back();
      return;
    }
    if (discardDialogPendingRef.current) {
      return;
    }
    discardDialogPendingRef.current = true;
    try {
      const result = await Dialog.confirm({
        title: editCopy.discardConfirmTitle,
        content: editCopy.discardConfirmContent,
        confirmText: editCopy.discardConfirmOk,
        cancelText: editCopy.discardConfirmCancel,
      });
      if (result && mountedRef.current) {
        router.back();
      }
    } catch {
      // Dialog 关闭/异常视为放弃返回，保持当前编辑状态
    } finally {
      discardDialogPendingRef.current = false;
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader
        onBack={handleBack}
        rightSlot={
          <button
            className="text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={saving}
            onClick={handleSave}
            type="button"
          >
            {saving ? editCopy.savingAction : editCopy.saveAction}
          </button>
        }
        title={subpagesCopy.edit}
      />

      <section className="flex flex-col gap-6 px-4 py-4">
        <div className="flex flex-col items-center gap-3 rounded-sy-lg bg-sy-bg-card p-5 shadow-sy-sm">
          <p className="self-start text-sm font-medium text-sy-text">{editCopy.avatarLabel}</p>
          <button
            aria-label={editCopy.avatarChangeAction}
            className="relative size-20 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm"
            onClick={handleCycleAvatar}
            type="button"
          >
            <Image alt={nickname} className="object-cover" fill sizes="80px" src={avatar} />
          </button>
          <button
            className="text-xs text-sy-primary transition-colors active:opacity-70"
            onClick={handleCycleAvatar}
            type="button"
          >
            {editCopy.avatarChangeAction}
          </button>
          <p className="text-[11px] text-sy-text-placeholder">{editCopy.avatarHint}</p>
        </div>

        <div className="flex flex-col gap-3 rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-sy-text-secondary">{editCopy.fieldNickname}</span>
            <input
              className="rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={NICKNAME_MAX}
              onBlur={() => {
                const error = getNicknameError(nickname, editCopy.validation);
                setErrors((prev) => ({ ...prev, nickname: error }));
              }}
              onChange={(event) => {
                setNickname(event.target.value);
                if (errors.nickname) {
                  setErrors((prev) => ({ ...prev, nickname: undefined }));
                }
              }}
              placeholder={editCopy.fieldNicknamePlaceholder}
              type="text"
              value={nickname}
            />
            {errors.nickname ? (
              <span className="text-[11px] text-sy-error">{errors.nickname}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-sy-text-secondary">{editCopy.fieldBio}</span>
              <span className="text-[11px] text-sy-text-placeholder">
                {editCopy.bioCounterTemplate(bio.length, BIO_MAX)}
              </span>
            </div>
            <textarea
              className="min-h-20 resize-none rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm leading-6 text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={BIO_MAX}
              onBlur={() => {
                if (bio.length > BIO_MAX) {
                  setErrors((prev) => ({ ...prev, bio: editCopy.validation.bioMax }));
                }
              }}
              onChange={(event) => {
                setBio(event.target.value);
                if (errors.bio) {
                  setErrors((prev) => ({ ...prev, bio: undefined }));
                }
              }}
              placeholder={editCopy.fieldBioPlaceholder}
              value={bio}
            />
            {errors.bio ? <span className="text-[11px] text-sy-error">{errors.bio}</span> : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-sy-text-secondary">{editCopy.fieldCity}</span>
            <input
              className="rounded-sy-md border border-sy-border bg-sy-bg-card px-3 py-2 text-sm text-sy-text outline-none focus-visible:border-sy-primary"
              maxLength={CITY_MAX}
              onChange={(event) => {
                setCity(event.target.value);
                if (errors.city) {
                  setErrors((prev) => ({ ...prev, city: undefined }));
                }
              }}
              placeholder={editCopy.fieldCityPlaceholder}
              type="text"
              value={city}
            />
            {errors.city ? <span className="text-[11px] text-sy-error">{errors.city}</span> : null}
          </label>
        </div>
      </section>
    </div>
  );
}
