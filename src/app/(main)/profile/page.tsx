import { ProfileBrandHeader } from '../_components/profile/ProfileBrandHeader';
import { ProfileContentEntries } from '../_components/profile/ProfileContentEntries';
import { ProfileFunctionsList } from '../_components/profile/ProfileFunctionsList';
import { ProfileUserCard } from '../_components/profile/ProfileUserCard';

export default function ProfilePage() {
  return (
    <div className="flex flex-col">
      <ProfileBrandHeader />
      <ProfileUserCard />
      <ProfileContentEntries />
      <ProfileFunctionsList />
    </div>
  );
}
