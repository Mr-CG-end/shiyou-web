'use client';

import { PullToRefresh } from 'antd-mobile';
import { appCopy } from '@/content/copy';
import type { HomeLocationStatus } from './home-location';
import { HomeBrandHeader } from './HomeBrandHeader';
import { HomeDataProvider, useHomeData } from './HomeDataContext';
import { HomeFeedSection } from './HomeFeedSection';
import { HomeGuideBanners } from './HomeGuideBanners';
import { HomeLocationSheet } from './HomeLocationSheet';
import { HomeRankingPair } from './HomeRankingPair';
import { HomeSearchBar } from './HomeSearchBar';

function selectLocationStatusCopy(status: HomeLocationStatus): string {
  const copy = appCopy.homePage.location;
  switch (status) {
    case 'idle': {
      return copy.idle;
    }
    case 'locating': {
      return copy.locating;
    }
    case 'located': {
      return copy.located;
    }
    case 'denied': {
      return copy.denied;
    }
    case 'failed': {
      return copy.failed;
    }
    default: {
      // 穷尽性检查:任意新增的 HomeLocationStatus 必须在此显式映射文案。
      const exhaustiveCheck: never = status;
      return exhaustiveCheck;
    }
  }
}

function HomePullToRefreshFrame(props: { children: React.ReactNode }) {
  const { currentSchool, location, refreshCurrentSchool } = useHomeData();
  const copy = appCopy.homePage.pullToRefresh;
  const locationCopy = appCopy.homePage.location;

  return (
    <PullToRefresh
      onRefresh={async () => {
        await refreshCurrentSchool();
      }}
      renderText={(status) => (
        <span className="text-xs text-sy-text-secondary">
          {status === 'refreshing' && currentSchool?.mode === 'manual'
            ? locationCopy.manualRefreshText
            : copy[status]}
        </span>
      )}
    >
      {/*
        定位状态对外的可访问/可验证节点:视觉上隐藏(sr-only),但在 a11y 树与 e2e
        测试(data-testid)中始终可达。`data-status` 取值为 idle | locating | located
        | denied | failed,与 design.md「状态可验证性」节定义对齐。
      */}
      <div
        aria-live="polite"
        className="sr-only"
        data-status={location.status}
        data-testid="home-location-status"
      >
        {selectLocationStatusCopy(location.status)}
      </div>
      {props.children}
    </PullToRefresh>
  );
}

export function HomePageClient() {
  return (
    <HomeDataProvider>
      <HomePullToRefreshFrame>
        <div className="flex flex-col gap-4">
          <HomeBrandHeader />
          <HomeSearchBar />
          <HomeRankingPair />
          <HomeGuideBanners />
          <HomeFeedSection />
        </div>
        <HomeLocationSheet />
      </HomePullToRefreshFrame>
    </HomeDataProvider>
  );
}
