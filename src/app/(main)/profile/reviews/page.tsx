import { appCopy } from '@/content/copy';
import { MyReviewsList } from '../../_components/profile/MyReviewsList';
import { ProfileSubpageHeader } from '../../_components/profile/ProfileSubpageHeader';

export default function MyReviewsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <ProfileSubpageHeader title={appCopy.profilePage.subpages.reviews} />
      <MyReviewsList />
    </div>
  );
}
