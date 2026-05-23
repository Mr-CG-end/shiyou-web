import { ChevronRight, KeyRound, Mail, Sparkles, UserX } from 'lucide-react';
import { appCopy } from '@/content/copy';

const ICONS = {
  password: KeyRound,
  email: Mail,
  deactivate: UserX,
} as const;

type EntryKey = keyof typeof ICONS;

export function ProfileSettingsPlaceholder() {
  const settingsCopy = appCopy.profilePage.settingsPage;
  const entries: { key: EntryKey; label: string; hint: string }[] = [
    {
      key: 'password',
      label: settingsCopy.entries.password.label,
      hint: settingsCopy.entries.password.hint,
    },
    {
      key: 'email',
      label: settingsCopy.entries.email.label,
      hint: settingsCopy.entries.email.hint,
    },
    {
      key: 'deactivate',
      label: settingsCopy.entries.deactivate.label,
      hint: settingsCopy.entries.deactivate.hint,
    },
  ];

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-4">
      <div className="rounded-sy-lg bg-sy-bg-card shadow-sy-sm">
        <h2 className="px-4 pt-4 pb-2 text-sm font-semibold text-sy-text">
          {settingsCopy.sectionTitle}
        </h2>
        <ul className="divide-y divide-sy-bg/80">
          {entries.map((entry) => {
            const Icon = ICONS[entry.key];
            return (
              <li className="flex items-center gap-3 px-4 py-4 opacity-60" key={entry.key}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sy-bg text-sy-text/60">
                  <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-sy-text">{entry.label}</p>
                  <p className="mt-0.5 text-[11px] text-sy-text-secondary">{entry.hint}</p>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-sy-text/30" />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col items-center gap-2 rounded-sy-lg bg-sy-primary-light/40 px-4 py-6 text-center">
        <span className="inline-flex size-10 items-center justify-center rounded-full bg-white text-sy-primary shadow-sy-sm">
          <Sparkles aria-hidden="true" className="size-5" strokeWidth={2} />
        </span>
        <p className="max-w-[260px] text-sm leading-6 text-sy-text-secondary">
          {settingsCopy.comingSoonNotice}
        </p>
      </div>
    </section>
  );
}
