import { HomeBrandHeader } from './_components/home/HomeBrandHeader';
import { HomeFeedSection } from './_components/home/HomeFeedSection';
import { HomeGuideBanners } from './_components/home/HomeGuideBanners';
import { HomeLocationProvider } from './_components/home/HomeLocationContext';
import { HomeRankingPair } from './_components/home/HomeRankingPair';
import { HomeSearchBar } from './_components/home/HomeSearchBar';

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
