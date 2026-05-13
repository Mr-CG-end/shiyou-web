import { appCopy } from '@/content/copy';
import { ProfileSettingsPlaceholder } from '../../_components/profile/ProfileSettingsPlaceholder';
import { ProfileSubpageHeader } from '../../_components/profile/ProfileSubpageHeader';

export default function ProfileSettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.settings} />
      <ProfileSettingsPlaceholder />
    </div>
  );
}
