import { ProfileBrandHeader } from './_components/ProfileBrandHeader';
import { ProfileContentEntries } from './_components/ProfileContentEntries';
import { ProfileFunctionsList } from './_components/ProfileFunctionsList';
import { ProfileUserCard } from './_components/ProfileUserCard';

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
