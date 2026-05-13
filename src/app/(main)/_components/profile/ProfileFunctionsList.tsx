import { User, Settings, Info, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export function ProfileFunctionsList() {
  const { functions } = appCopy.profilePage;
  const items = [
    {
      id: 'edit',
      icon: User,
      label: functions.editProfile,
      color: 'text-orange-400',
      href: '/profile/edit',
    },
    {
      id: 'settings',
      icon: Settings,
      label: functions.settings,
      color: 'text-blue-400',
      href: '/profile/settings',
    },
    {
      id: 'about',
      icon: Info,
      label: functions.about,
      color: 'text-indigo-400',
      href: '/profile/about',
    },
  ];

  return (
    <div className="mx-4 mt-8">
      <h3 className="text-sy-title mb-3 flex items-center gap-1.5 text-base font-bold before:block before:h-4 before:w-1.5 before:rounded-full before:bg-sy-primary">
        常用功能
      </h3>
      <div className="flex flex-col rounded-3xl bg-white px-5 py-2 shadow-sy-sm">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <Link
              className={`flex items-center gap-4 py-4 transition-colors active:opacity-70 ${
                index === items.length - 1 ? '' : 'border-b border-sy-bg/80'
              }`}
              href={item.href}
              key={item.id}
            >
              <div
                className={`flex size-8 shrink-0 items-center justify-center rounded-full bg-sy-bg ${item.color}`}
              >
                <Icon className="size-4" />
              </div>
              <span className="text-sy-title flex-1 text-left text-sm font-medium">
                {item.label}
              </span>
              <ChevronRight className="size-4 shrink-0 text-sy-text/30" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
