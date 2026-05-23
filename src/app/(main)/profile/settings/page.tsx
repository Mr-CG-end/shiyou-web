import { appCopy } from '@/content/copy';
import { ProfileSettingsPlaceholder } from '../_components/ProfileSettingsPlaceholder';
import { ProfileSubpageHeader } from '../_components/ProfileSubpageHeader';

export default function ProfileSettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.settings} />
      <ProfileSettingsPlaceholder />
    </div>
  );
}
