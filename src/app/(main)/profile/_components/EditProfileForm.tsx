'use client';

import { Dialog, Toast } from 'antd-mobile';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getProfile, updateProfile, uploadAvatar } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';
import { ProfileSubpageHeader } from './ProfileSubpageHeader';

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 20;
const BIO_MAX = 150;
const CITY_MAX = 20;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/jpg']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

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

  const [initialUser, setInitialUser] = useState<ProfileUser | null>(null);
  const [avatar, setAvatar] = useState('');
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const discardDialogPendingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    async function loadProfile() {
      const result = await getProfile();
      if (!mountedRef.current) {
        return;
      }
      if (result.ok) {
        setInitialUser(result.data);
        setAvatar(result.data.avatar);
        setNickname(result.data.nickname);
        setBio(result.data.bio);
        setCity(result.data.city);
      }
    }

    void loadProfile();

    return () => {
      mountedRef.current = false;
      for (const id of saveTimersRef.current) {
        window.clearTimeout(id);
      }
      saveTimersRef.current = [];
    };
  }, []);

  const isDirty =
    initialUser !== null &&
    (avatar !== initialUser.avatar ||
      nickname !== initialUser.nickname ||
      bio !== initialUser.bio ||
      city !== initialUser.city);

  const handleTriggerFileSelect = () => {
    if (uploading || saving) {
      return;
    }
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      Toast.show({ icon: 'fail', content: editCopy.avatarTypeError });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      Toast.show({ icon: 'fail', content: editCopy.avatarSizeError });
      return;
    }

    setUploading(true);
    const toast = Toast.show({
      icon: 'loading',
      content: editCopy.avatarUploadingAction,
      duration: 0,
    });

    const result = await uploadAvatar(file);
    toast.close();

    if (!mountedRef.current) {
      return;
    }
    setUploading(false);

    if (result.ok) {
      setAvatar(result.data);
      Toast.show({ icon: 'success', content: editCopy.avatarUploadedToast });
    } else {
      Toast.show({ icon: 'fail', content: editCopy.avatarUploadFailedToast });
    }

    // 清空 input 确保同一文件能再次触发 onChange
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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

  const handleSave = async () => {
    if (!initialUser || saving || uploading) {
      return;
    }
    const nextErrors = validateAll();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstError = nextErrors.nickname ?? nextErrors.bio ?? nextErrors.city;
      Toast.show({ icon: 'fail', content: firstError ?? '' });
      return;
    }
    setSaving(true);
    const result = await updateProfile({
      nickname: nickname.trim(),
      bio,
      city,
    });
    if (!mountedRef.current) {
      return;
    }
    setSaving(false);

    if (result.ok) {
      Toast.show({ icon: 'success', content: editCopy.savedToast });
      const navTimer = window.setTimeout(() => {
        if (!mountedRef.current) {
          return;
        }
        router.back();
      }, 600);
      saveTimersRef.current.push(navTimer);
    } else {
      Toast.show({ icon: 'fail', content: result.error.message });
    }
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

  if (!initialUser) {
    return (
      <div className="flex flex-1 flex-col">
        <ProfileSubpageHeader title={subpagesCopy.edit} />
        <section aria-hidden="true" className="flex flex-col gap-6 px-4 py-4">
          <div className="h-40 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
          <div className="h-72 animate-pulse rounded-sy-lg bg-sy-bg-card shadow-sy-sm" />
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader
        onBack={handleBack}
        rightSlot={
          <button
            className="text-sm font-medium text-sy-primary disabled:opacity-50"
            disabled={saving || uploading}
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
          <input
            className="hidden"
            onChange={handleAvatarChange}
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg"
          />
          <button
            aria-label={editCopy.avatarChangeAction}
            className="relative size-20 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm transition-transform active:scale-95"
            disabled={uploading || saving}
            onClick={handleTriggerFileSelect}
            type="button"
          >
            {avatar ? (
              <Image alt={nickname} className="object-cover" fill sizes="80px" src={avatar} />
            ) : (
              <div className="size-full bg-sy-border" />
            )}
            {uploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] text-white">
                {editCopy.avatarUploadingAction}
              </div>
            ) : null}
          </button>
          <button
            className="text-xs text-sy-primary transition-colors active:opacity-70 disabled:opacity-50"
            disabled={uploading || saving}
            onClick={handleTriggerFileSelect}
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
