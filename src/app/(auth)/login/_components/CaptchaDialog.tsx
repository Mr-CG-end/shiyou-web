'use client';

import { ArrowRight, RefreshCw, X } from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { SyDialog } from '@/components/ui/SyDialog';
import { SyFormError } from '@/components/ui/SyFormError';
import { appCopy } from '@/content/copy';
import { requestCaptchaChallenge, verifyCaptchaChallenge } from '@/libs/api/auth';
import type { CaptchaScene, RequestCaptchaChallengeResponse } from '@/types/auth';
import styles from './CaptchaDialog.module.css';

type SlidePoint = {
  x: number;
  y: number;
};

const captchaDialogCopy = appCopy.authPage.captchaDialog;

const captchaDialogPanelStyle: CSSProperties = {
  maxWidth: 'none',
  padding: 16,
  width: 'min(380px, calc(100vw - 16px))',
};

const CAPTCHA_SOURCE_WIDTH = 300;
const CAPTCHA_SOURCE_HEIGHT = 220;

type CaptchaDisplaySize = {
  width: number;
  height: number;
  scale: number;
};

function getCaptchaDisplaySize(): CaptchaDisplaySize {
  const availableWidth =
    typeof window === 'undefined' ? CAPTCHA_SOURCE_WIDTH : window.innerWidth - 64;
  const width = Math.min(CAPTCHA_SOURCE_WIDTH, Math.max(220, availableWidth));
  const scale = width / CAPTCHA_SOURCE_WIDTH;
  return {
    width,
    height: Math.round(CAPTCHA_SOURCE_HEIGHT * scale),
    scale,
  };
}

function scaleCaptchaValue(value: number, scale: number): number {
  return Math.round(value * scale);
}

function clampCaptchaValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function noopCleanup(): void {
  /* no-op cleanup used when the dialog is closed */
}

export function CaptchaDialog(props: {
  open: boolean;
  scene: CaptchaScene;
  onResolve: (token?: string) => void;
  onCancel: () => void;
}) {
  const [challenge, setChallenge] = useState<RequestCaptchaChallengeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [captchaSize, setCaptchaSize] = useState<CaptchaDisplaySize>(getCaptchaDisplaySize);
  const [thumbX, setThumbX] = useState(0);
  const dragStateRef = useRef<{
    pointerStartX: number;
    thumbStartX: number;
    moved: boolean;
  } | null>(null);
  const latestThumbXRef = useRef(0);

  const scaledThumbWidth = challenge
    ? scaleCaptchaValue(challenge.thumbWidth, captchaSize.scale)
    : 0;
  const scaledThumbHeight = challenge
    ? scaleCaptchaValue(challenge.thumbHeight, captchaSize.scale)
    : 0;
  const scaledThumbY = challenge ? scaleCaptchaValue(challenge.thumbY, captchaSize.scale) : 0;
  const maxThumbX = Math.max(0, captchaSize.width - scaledThumbWidth);

  const getInitialThumbX = () => {
    if (!challenge) {
      return 0;
    }
    return clampCaptchaValue(scaleCaptchaValue(challenge.thumbX, captchaSize.scale), 0, maxThumbX);
  };

  const resetThumbPosition = () => {
    const initialX = getInitialThumbX();
    latestThumbXRef.current = initialX;
    setThumbX(initialX);
  };

  useEffect(() => {
    if (!props.open) {
      return noopCleanup;
    }
    const updateSize = () => {
      setCaptchaSize(getCaptchaDisplaySize());
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
    };
  }, [props.open]);

  useEffect(() => {
    if (!challenge) {
      return;
    }
    const initialX = getInitialThumbX();
    latestThumbXRef.current = initialX;
    setThumbX(initialX);
  }, [challenge, captchaSize.scale, maxThumbX]);

  useEffect(() => {
    if (!props.open) {
      setChallenge(null);
      setIsLoading(false);
      setIsVerifying(false);
      setFailureMessage(null);
      return noopCleanup;
    }

    let ignored = false;
    async function loadChallenge() {
      setIsLoading(true);
      setFailureMessage(null);
      const result = await requestCaptchaChallenge({ scene: props.scene });
      if (ignored) {
        return;
      }
      setIsLoading(false);
      if (!result.ok && result.error.code === 'captcha_not_needed') {
        props.onResolve();
        return;
      }
      if (result.ok) {
        setChallenge(result.data);
        return;
      }
      setChallenge(null);
      setFailureMessage(captchaDialogCopy.loadFailed);
    }

    void loadChallenge();
    return () => {
      ignored = true;
    };
  }, [props.open, props.scene]);

  const handleRefresh = async () => {
    setIsLoading(true);
    setIsVerifying(false);
    setFailureMessage(null);
    const result = await requestCaptchaChallenge({ scene: props.scene });
    setIsLoading(false);
    if (!result.ok && result.error.code === 'captcha_not_needed') {
      props.onResolve();
      return;
    }
    if (result.ok) {
      setChallenge(result.data);
      return;
    }
    setChallenge(null);
    setFailureMessage(captchaDialogCopy.loadFailed);
  };

  const handleConfirm = async (point: SlidePoint, reset: () => void) => {
    if (isVerifying) {
      return;
    }
    if (!challenge) {
      setFailureMessage(captchaDialogCopy.failureMessage);
      reset();
      return;
    }

    setIsVerifying(true);
    setFailureMessage(null);
    const result = await verifyCaptchaChallenge({
      captchaId: challenge.captchaId,
      scene: props.scene,
      x: Math.round(point.x / captchaSize.scale),
      y: Math.round(point.y / captchaSize.scale),
    });
    setIsVerifying(false);

    if (result.ok) {
      props.onResolve(result.data.captchaToken);
      return;
    }

    setFailureMessage(result.error.message || captchaDialogCopy.failureMessage);
    reset();
  };

  const handleDragStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!challenge || isLoading || isVerifying) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerStartX: event.clientX,
      thumbStartX: latestThumbXRef.current,
      moved: false,
    };
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }
    const deltaX = event.clientX - dragState.pointerStartX;
    const nextX = clampCaptchaValue(dragState.thumbStartX + deltaX, 0, maxThumbX);
    dragState.moved = dragState.moved || Math.abs(deltaX) > 2;
    latestThumbXRef.current = nextX;
    setThumbX(nextX);
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    dragStateRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!dragState?.moved) {
      return;
    }
    void handleConfirm(
      {
        x: latestThumbXRef.current,
        y: scaledThumbY,
      },
      resetThumbPosition,
    );
  };

  return (
    <SyDialog
      ariaLabel={captchaDialogCopy.title}
      onClose={props.onCancel}
      open={props.open}
      panelStyle={captchaDialogPanelStyle}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-sy-text">{captchaDialogCopy.title}</h2>
          <p className="mt-1 text-sm leading-6 text-sy-text-secondary">
            {captchaDialogCopy.description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            aria-label={captchaDialogCopy.refreshAriaLabel}
            className="grid size-8 place-items-center rounded-sy-full border border-sy-border bg-sy-bg-card text-sy-text-secondary transition-colors hover:border-sy-text-placeholder hover:text-sy-text disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isLoading || isVerifying}
            onClick={handleRefresh}
            type="button"
          >
            <RefreshCw aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
          <button
            aria-label={captchaDialogCopy.closeAriaLabel}
            className="grid size-8 place-items-center rounded-sy-full border border-sy-border bg-sy-bg-card text-sy-text-secondary transition-colors hover:border-sy-text-placeholder hover:text-sy-text"
            onClick={props.onCancel}
            type="button"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>
      <div className="overflow-hidden rounded-sy-lg border border-sy-border bg-sy-bg-card p-2">
        {challenge && !isLoading ? (
          <div className={styles.captchaSlideFrame}>
            <div
              className={styles.captchaPicture}
              style={{ height: captchaSize.height, width: captchaSize.width }}
            >
              <Image
                alt=""
                className={styles.captchaPictureImage}
                draggable={false}
                height={captchaSize.height}
                src={challenge.imageUrl}
                unoptimized
                width={captchaSize.width}
              />
              <div
                className={styles.captchaTile}
                style={{
                  height: scaledThumbHeight,
                  left: thumbX,
                  top: scaledThumbY,
                  width: scaledThumbWidth,
                }}
              >
                <Image
                  alt=""
                  className={styles.captchaTileImage}
                  draggable={false}
                  height={scaledThumbHeight}
                  src={challenge.thumbUrl}
                  unoptimized
                  width={scaledThumbWidth}
                />
              </div>
            </div>
            <div className={styles.captchaTrack} style={{ width: captchaSize.width }}>
              <div className={styles.captchaTrackLine} />
              <button
                aria-label={captchaDialogCopy.title}
                className={styles.captchaDragButton}
                disabled={isVerifying}
                onPointerCancel={handleDragEnd}
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                style={{
                  left: thumbX,
                  width: scaledThumbWidth,
                }}
                type="button"
              >
                <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.25} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex h-[216px] items-center justify-center rounded-sy-md bg-sy-primary-light/30 text-xs text-sy-text-secondary">
            {captchaDialogCopy.loadingChallenge}
          </div>
        )}
      </div>
      <SyFormError message={failureMessage} />
    </SyDialog>
  );
}
