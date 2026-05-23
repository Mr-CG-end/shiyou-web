'use client';

import { Tabs } from 'antd-mobile';
import { appCopy } from '@/content/copy';
import type { NotificationTab } from '@/content/mock/notifications';

type Props = {
  activeTab: NotificationTab;
  onTabChange: (next: NotificationTab) => void;
};

const TAB_KEYS: NotificationTab[] = ['all', 'system', 'audit', 'interaction'];

function isValidTab(key: string): key is NotificationTab {
  return key === 'all' || key === 'system' || key === 'audit' || key === 'interaction';
}

export function NotificationsTabs({ activeTab, onTabChange }: Props) {
  const tabsCopy = appCopy.notificationsPage.tabs;

  return (
    <div className="relative z-10 mx-4 -mt-6 rounded-sy-lg bg-sy-bg-card px-2 shadow-sy-md">
      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          if (isValidTab(key)) {
            onTabChange(key);
          }
        }}
      >
        {TAB_KEYS.map((key) => (
          <Tabs.Tab key={key} title={tabsCopy[key]} />
        ))}
      </Tabs>
    </div>
  );
}
