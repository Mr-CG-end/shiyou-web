import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';

type SyBannerTone = 'info' | 'warning' | 'success';

type ToneStyle = {
  container: string;
  icon: string;
  defaultIcon: React.ReactNode;
};

const TONE_STYLES: Record<SyBannerTone, ToneStyle> = {
  info: {
    container: 'bg-sy-primary-light',
    icon: 'text-sy-primary',
    defaultIcon: <ShieldAlert aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />,
  },
  warning: {
    container: 'bg-amber-50',
    icon: 'text-sy-warning',
    defaultIcon: <AlertTriangle aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />,
  },
  success: {
    container: 'bg-emerald-50',
    icon: 'text-sy-success',
    defaultIcon: <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />,
  },
};

export function SyBanner(props: {
  tone: SyBannerTone;
  message: React.ReactNode;
  icon?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}) {
  const style = TONE_STYLES[props.tone];
  const icon = props.icon ?? style.defaultIcon;

  return (
    <div
      className={`flex items-start gap-2.5 rounded-sy-lg px-4 py-3 text-sm leading-5 text-sy-text ${style.container}`}
      role="status"
    >
      <span className={`mt-0.5 ${style.icon}`}>{icon}</span>
      <div className="flex-1">{props.message}</div>
      {props.onDismiss ? (
        <button
          aria-label={props.dismissLabel ?? '关闭提示'}
          className="-mt-1 -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-sy-full text-sy-text-secondary transition-colors hover:bg-black/5 hover:text-sy-text"
          onClick={props.onDismiss}
          type="button"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}
