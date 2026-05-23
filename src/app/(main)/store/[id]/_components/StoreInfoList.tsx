import type { LucideIcon } from 'lucide-react';
import { Clock, Compass, MapPin, Utensils } from 'lucide-react';
import { appCopy } from '@/content/copy';
import type { StoreDetailData } from '@/content/mock/store-detail';

const copy = appCopy.storeDetailPage.info;

type InfoRow = {
  icon: LucideIcon;
  label: string;
  value: string;
};

function buildRows(info: StoreDetailData['info']): InfoRow[] {
  const rows: InfoRow[] = [];
  if (info.address) {
    rows.push({ icon: MapPin, label: copy.addressLabel, value: info.address });
  }
  if (info.openHours) {
    rows.push({ icon: Clock, label: copy.openHoursLabel, value: info.openHours });
  }
  if (info.category) {
    rows.push({ icon: Utensils, label: copy.categoryLabel, value: info.category });
  }
  if (info.locationDescription) {
    rows.push({
      icon: Compass,
      label: copy.locationLabel,
      value: info.locationDescription,
    });
  }
  return rows;
}

export function StoreInfoList({ info }: { info: StoreDetailData['info'] }) {
  const rows = buildRows(info);
  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="mx-3 mt-3 rounded-sy-lg bg-sy-bg-card px-4 py-3 shadow-sy-sm">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="text-[14px] font-bold text-sy-text">{copy.sectionTitle}</h2>
        {info.updatedAt ? (
          <span className="text-[11px] text-sy-text-placeholder">
            {copy.updatedAtTemplate(info.updatedAt)}
          </span>
        ) : null}
      </header>

      <ul className="space-y-2.5">
        {rows.map(({ icon: Icon, label, value }) => (
          <li className="flex items-start gap-2 text-[13px]" key={label}>
            <Icon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-sy-text-placeholder"
              strokeWidth={1.8}
            />
            <span className="shrink-0 text-sy-text-secondary">{label}</span>
            <span className="ml-auto min-w-0 flex-1 text-right text-sy-text">{value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
