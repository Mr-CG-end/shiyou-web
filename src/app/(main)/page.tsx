import { HomeBrandHeader } from './_home/HomeBrandHeader';
import { HomeFeedSection } from './_home/HomeFeedSection';
import { HomeGuideBanners } from './_home/HomeGuideBanners';
import { HomeLocationProvider } from './_home/HomeLocationContext';
import { HomeRankingPair } from './_home/HomeRankingPair';
import { HomeSearchBar } from './_home/HomeSearchBar';

export default function HomePage() {
  return (
    <HomeLocationProvider>
      <div className="flex flex-col gap-4">
        <HomeBrandHeader />
        <HomeSearchBar />
        <HomeRankingPair />
        <HomeGuideBanners />
        <HomeFeedSection />
      </div>
    </HomeLocationProvider>
  );
}
