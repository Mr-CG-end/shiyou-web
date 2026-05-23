import { appCopy } from '@/content/copy';
import { MyLikesList } from '../_components/MyLikesList';
import { ProfileSubpageHeader } from '../_components/ProfileSubpageHeader';

export default function MyLikesPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.likes} />
      <MyLikesList />
    </div>
  );
}
