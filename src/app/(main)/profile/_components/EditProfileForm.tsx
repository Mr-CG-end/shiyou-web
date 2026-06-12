'use client';

import { Dialog, Popup, Slider, Toast } from 'antd-mobile';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getProfile } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';
import { saveProfileChanges } from './profile-edit-save';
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

  // 头像裁剪相关状态
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [originFile, setOriginFile] = useState<File | null>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imageRenderSize, setImageRenderSize] = useState({ w: 0, h: 0 });
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const discardDialogPendingRef = useRef(false);
  const avatarSelectionToastPendingRef = useRef(false);
  const pendingAvatarPreviewUrlRef = useRef<string | null>(null);

  const imageNaturalSizeRef = useRef({ w: 0, h: 0 });
  const isDraggingRef = useRef(false);
  const startTouchRef = useRef({ x: 0, y: 0 });
  const startOffsetRef = useRef({ x: 0, y: 0 });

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
      if (pendingAvatarPreviewUrlRef.current) {
        URL.revokeObjectURL(pendingAvatarPreviewUrlRef.current);
        pendingAvatarPreviewUrlRef.current = null;
      }
    };
  }, []);

  useEffect(
    () => () => {
      if (cropImageSrc) {
        URL.revokeObjectURL(cropImageSrc);
      }
    },
    [cropImageSrc],
  );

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

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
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

    const objectUrl = URL.createObjectURL(file);
    const img = typeof window !== 'undefined' && window.Image ? new window.Image() : null;
    if (img) {
      const loadAvatarPreview = async () => {
        img.src = objectUrl;
        try {
          await img.decode();
        } catch {
          URL.revokeObjectURL(objectUrl);
          Toast.show({ icon: 'fail', content: editCopy.avatarUploadFailedToast });
          return;
        }

        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        const cropSize = 280;
        const fitScale = Math.max(cropSize / nw, cropSize / nh);
        const renderW = nw * fitScale;
        const renderH = nh * fitScale;

        imageNaturalSizeRef.current = { w: nw, h: nh };
        setImageRenderSize({ w: renderW, h: renderH });
        setScale(1);
        setPosition({ x: 0, y: 0 });
        setCropImageSrc(objectUrl);
        setOriginFile(file);
      };

      void loadAvatarPreview();
    } else {
      setCropImageSrc(objectUrl);
      setOriginFile(file);
    }

    // 清空 input 确保同一文件能再次触发 onChange
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const replacePendingAvatar = (file: File) => {
    if (pendingAvatarPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingAvatarPreviewUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    pendingAvatarPreviewUrlRef.current = previewUrl;
    setPendingAvatarFile(file);
    setAvatar(previewUrl);
  };

  const clearPendingAvatarPreview = () => {
    if (!pendingAvatarPreviewUrlRef.current) {
      return;
    }
    URL.revokeObjectURL(pendingAvatarPreviewUrlRef.current);
    pendingAvatarPreviewUrlRef.current = null;
  };

  const handleCancelCrop = () => {
    setCropImageSrc(null);
    setOriginFile(null);
  };

  const handleCropPopupAfterClose = () => {
    if (!avatarSelectionToastPendingRef.current) {
      return;
    }
    avatarSelectionToastPendingRef.current = false;
    Toast.show({ icon: 'success', content: editCopy.avatarSelectedToast });
  };

  const handleResetCrop = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      return;
    }
    const touch = event.touches.item(0);
    if (!touch) {
      return;
    }
    isDraggingRef.current = true;
    setIsDragging(true);
    startTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
    };
    startOffsetRef.current = { ...position };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || event.touches.length !== 1) {
      return;
    }
    const touch = event.touches.item(0);
    if (!touch) {
      return;
    }
    const diffX = touch.clientX - startTouchRef.current.x;
    const diffY = touch.clientY - startTouchRef.current.y;
    setPosition({
      x: startOffsetRef.current.x + diffX,
      y: startOffsetRef.current.y + diffY,
    });
  };

  const handleTouchEnd = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  const handleConfirmCrop = async () => {
    if (!cropImageSrc || !originFile) {
      return;
    }

    setUploading(true);
    const toast = Toast.show({
      icon: 'loading',
      content: editCopy.avatarProcessingAction,
      duration: 0,
      maskClickable: false,
    });

    try {
      const cropSize = 280;
      const exportSize = 560; // 2倍物理像素，Retina级清晰
      const ratio = exportSize / cropSize;

      const canvas = document.createElement('canvas');
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not get context');
      }

      const img = typeof window !== 'undefined' && window.Image ? new window.Image() : null;
      if (!img) {
        throw new Error('Image not supported');
      }

      img.src = cropImageSrc;
      await img.decode();

      // 计算图片在裁剪框中的绝对显示区域，投影到 Canvas
      const imageLeft = cropSize / 2 + position.x - (imageRenderSize.w * scale) / 2;
      const imageTop = cropSize / 2 + position.y - (imageRenderSize.h * scale) / 2;
      const imageWidth = imageRenderSize.w * scale;
      const imageHeight = imageRenderSize.h * scale;

      const dx = imageLeft * ratio;
      const dy = imageTop * ratio;
      const dw = imageWidth * ratio;
      const dh = imageHeight * ratio;

      // 绘制白色底色
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, exportSize, exportSize);

      ctx.drawImage(img, dx, dy, dw, dh);

      const avatarDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const avatarResponse = await fetch(avatarDataUrl);
      const blob = await avatarResponse.blob();

      if (blob.size === 0) {
        throw new Error('Blob export failed');
      }

      const croppedFile = new File([blob], originFile.name, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });

      toast.close();

      if (!mountedRef.current) {
        return;
      }
      setUploading(false);
      replacePendingAvatar(croppedFile);
      avatarSelectionToastPendingRef.current = true;
      setCropImageSrc(null);
      setOriginFile(null);
    } catch {
      toast.close();
      if (mountedRef.current) {
        setUploading(false);
        Toast.show({ icon: 'fail', content: editCopy.avatarUploadFailedToast });
      }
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
    const saveToast = Toast.show({
      icon: 'loading',
      content: editCopy.savingAction,
      duration: 0,
      maskClickable: false, // 锁定全局操作
    });

    const nextProfileInput = {
      nickname: nickname.trim(),
      bio,
      city,
    };
    const result = await saveProfileChanges({
      pendingAvatarFile,
      profileInput: nextProfileInput,
    });
    saveToast.close();

    if (!mountedRef.current) {
      return;
    }
    setSaving(false);

    if (result.ok) {
      if (result.data.avatar) {
        clearPendingAvatarPreview();
        setPendingAvatarFile(null);
        setAvatar(result.data.avatar);
      }
      setInitialUser((prev) =>
        prev
          ? {
              ...prev,
              ...nextProfileInput,
              avatar: result.data.avatar ?? avatar,
            }
          : prev,
      );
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
                {editCopy.avatarProcessingAction}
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

      {/* 头像 H5 裁剪视窗 Popup */}
      <Popup
        afterClose={handleCropPopupAfterClose}
        bodyStyle={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}
        position="right"
        visible={cropImageSrc !== null}
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-800 bg-neutral-900 px-4 text-white">
          <button
            type="button"
            onClick={handleCancelCrop}
            className="text-sm font-medium text-neutral-400 active:text-neutral-200"
          >
            {editCopy.avatarCropCancel}
          </button>
          <span className="text-[15px] font-bold tracking-wide">{editCopy.avatarCropTitle}</span>
          <button
            type="button"
            onClick={handleConfirmCrop}
            className="text-sm font-bold text-sy-primary active:opacity-80"
          >
            {editCopy.avatarCropConfirm}
          </button>
        </div>

        {/* 裁剪手势控制的核心交互区 */}
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-neutral-950">
          <div
            className="relative flex aspect-square w-full touch-none items-center justify-center overflow-hidden bg-neutral-900 select-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {cropImageSrc && (
              <Image
                alt={editCopy.avatarCropPreviewAlt}
                draggable={false}
                height={imageRenderSize.h}
                src={cropImageSrc}
                unoptimized
                width={imageRenderSize.w}
                className="pointer-events-none max-w-none origin-center will-change-transform select-none"
                style={{
                  width: imageRenderSize.w,
                  height: imageRenderSize.h,
                  transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
                  transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                }}
              />
            )}

            {/* 悬浮在图片上方的圆形裁剪框 (带有巨大投影形成的黑色半透明遮罩) */}
            <div className="pointer-events-none absolute top-1/2 left-1/2 size-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(10,10,10,0.75),0_12px_40px_rgba(0,0,0,0.5)]" />
          </div>
        </div>

        {/* 下方的缩放平滑滑块与辅助按钮 */}
        <div className="flex w-full shrink-0 flex-col gap-5 border-t border-neutral-800 bg-neutral-900 px-6 py-6 pb-[calc(24px+env(safe-area-inset-bottom))] text-white">
          <div className="flex items-center gap-4">
            <ZoomOut className="size-4 text-neutral-400" />
            <div className="flex-1">
              <Slider
                min={1}
                max={3}
                step={0.01}
                value={scale}
                onChange={(val) => {
                  setScale(Array.isArray(val) ? val[0] : val);
                }}
                style={{ '--fill-color': 'var(--color-sy-primary, #ff6b6b)' }}
              />
            </div>
            <ZoomIn className="size-4 text-neutral-400" />
          </div>

          <div className="mt-1 flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetCrop}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3.5 py-1.5 text-xs text-neutral-300 transition-colors active:bg-white/10"
            >
              <RotateCcw className="size-3" />
              <span>{editCopy.avatarCropReset}</span>
            </button>
            <span className="text-[11px] text-neutral-500">{editCopy.avatarHint}</span>
          </div>
        </div>
      </Popup>
    </div>
  );
}
