import { appCopy } from '@/content/copy';
import { ProfileAboutContent } from '../_components/ProfileAboutContent';
import { ProfileSubpageHeader } from '../_components/ProfileSubpageHeader';

export default function ProfileAboutPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.about} />
      <ProfileAboutContent />
    </div>
  );
}
