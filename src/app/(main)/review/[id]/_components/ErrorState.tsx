import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { appCopy } from '@/content/copy';

type ErrorStateType = 'empty' | 'deleted' | 'error';

export function ErrorState({ onRetry, type }: { onRetry?: () => void; type: ErrorStateType }) {
  const router = useRouter();
  const copy = appCopy.reviewDetailPage;
  const current = type === 'error' ? copy.modals.errorState : copy.modals.deletedState;
  const illustration =
    type === 'error'
      ? '/assets/illustrations/search/search-error.webp'
      : '/assets/illustrations/search/search-empty.webp';
  const illustrationAlt =
    type === 'error' ? copy.states.errorIllustrationAlt : copy.states.emptyIllustrationAlt;

  return (
    <div className="flex min-h-[calc(100dvh-45px)] flex-col items-center justify-center bg-sy-bg px-6 py-12 text-center">
      <div className="relative mb-6 size-56">
        <Image
          alt={illustrationAlt}
          className="object-contain opacity-90"
          fill
          sizes="224px"
          src={illustration}
        />
      </div>
      <h2 className="mb-2 text-xl font-bold text-sy-text">{current.title}</h2>
      <p className="mb-8 text-[15px] text-sy-text-secondary">{current.description}</p>
      <button
        className="h-11 w-full max-w-[200px] rounded-sy-full border border-sy-primary bg-sy-bg-card px-8 font-bold text-sy-primary"
        onClick={() => {
          if (type === 'error') {
            onRetry?.();
            return;
          }
          router.back();
        }}
        type="button"
      >
        {type === 'error'
          ? copy.modals.errorState.retryButton
          : copy.modals.deletedState.backButton}
      </button>

      {type === 'error' ? null : (
        <div className="mt-16 text-[13px] text-sy-text-placeholder">
          {copy.states.deletedFooterHint}
        </div>
      )}
    </div>
  );
}
