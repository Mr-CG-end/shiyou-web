import { appCopy } from '@/content/copy';

const copy = appCopy.storeDetailPage.states.noFilterMatches;

type StoreDetailNoFilterMatchesProps = {
  onReset: () => void;
};

export function StoreDetailNoFilterMatches({ onReset }: StoreDetailNoFilterMatchesProps) {
  return (
    <section className="mt-3 px-3">
      <div className="flex flex-col items-center justify-center rounded-sy-lg bg-sy-bg-card px-6 py-10 text-center shadow-sy-sm">
        <h3 className="text-[15px] font-bold text-sy-text">{copy.title}</h3>
        <p className="mt-1 text-[13px] text-sy-text-secondary">{copy.description}</p>
        <button
          className="mt-4 rounded-sy-full border border-sy-border bg-sy-bg-card px-5 py-2 text-[13px] font-medium text-sy-primary"
          onClick={onReset}
          type="button"
        >
          {copy.resetAction}
        </button>
      </div>
    </section>
  );
}
