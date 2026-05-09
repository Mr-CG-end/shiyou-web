import { HomeBrandHeader } from './_components/home/HomeBrandHeader';
import { HomeCategoryChips } from './_components/home/HomeCategoryChips';
import { HomeGuideBanners } from './_components/home/HomeGuideBanners';
import { HomeRankingPair } from './_components/home/HomeRankingPair';
import { HomeReviewFeed } from './_components/home/HomeReviewFeed';
import { HomeSearchBar } from './_components/home/HomeSearchBar';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-4">
      <HomeBrandHeader />
      <HomeSearchBar />
      <HomeRankingPair />
      <HomeGuideBanners />
      <HomeCategoryChips />
      <HomeReviewFeed />
    </div>
  );
}
