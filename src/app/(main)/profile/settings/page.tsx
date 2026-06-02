import { appCopy } from '@/content/copy';
import { AccountSecurityList } from '../_components/AccountSecurityList';
import { ProfileSubpageHeader } from '../_components/ProfileSubpageHeader';

export default function ProfileSettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.settings} />
      <AccountSecurityList />
    </div>
  );
}
