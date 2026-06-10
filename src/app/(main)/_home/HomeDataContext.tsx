'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Toast } from 'antd-mobile';
import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getHomeSnapshot } from '@/libs/api/home';
import { getNearestSchool } from '@/libs/api/school';
import type { SchoolOption } from '@/libs/api/school';
import { queryKeys } from '@/libs/query/keys';
import { QUERY_STALE_TIME } from '@/libs/query/options';
import type { CurrentSchoolPreference } from '@/libs/school/current-school';
import type { AuthApiResult } from '@/types/auth';
import type {
  HomeSnapshotResponse,
  RankedReview,
  RankedStore,
  ReviewCategoryKey,
  ReviewFeedItem,
} from '@/types/home';
import { useCurrentSchool } from '../_school/CurrentSchoolContext';
import { requestLocation } from './home-location';
import type { HomeLocationState } from './home-location';
import {
  HOME_FEED_PAGE_SIZE,
  buildHomeSnapshotQuery,
  homePageReducer,
  initialHomePageState,
} from './homePageReducer';
import type { HomePageAction, HomePageState } from './homePageReducer';

type RefreshOptions = {
  silent?: boolean;
};

type SchoolSelectionResult = { ok: true } | { ok: false; message: string };

type HomeDataContextValue = {
  activeCategory: ReviewCategoryKey;
  currentSchool: CurrentSchoolPreference | null;
  errorMessage: string | null;
  feedItems: ReviewFeedItem[];
  hasMore: boolean;
  isApplyingSchool: boolean;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  isLocationSheetOpen: boolean;
  isRefreshing: boolean;
  location: HomeLocationState;
  rankedReviews: RankedReview[];
  rankedStores: RankedStore[];
  closeLocationSheet: () => void;
  loadMore: () => void;
  openLocationSheet: () => void;
  refreshCurrentSchool: (options?: RefreshOptions) => Promise<void>;
  retryFeed: () => void;
  selectManualSchool: (school: SchoolOption) => Promise<SchoolSelectionResult>;
  selectNearestSchool: () => Promise<SchoolSelectionResult>;
  setActiveCategory: (category: ReviewCategoryKey) => void;
};

const HomeDataContext = createContext<HomeDataContextValue | null>(null);

/**
 * 把 reducer 切片折叠成 `useHomeData()` 暴露的只读视图。
 *
 * 本视图刻意保持与原 useState 版本一致的语义,以避免影响下游消费方:
 * - `isInitialLoading`:在 `idle / loading / refreshing` 时都为真,使刷新过程中信息流
 *   与榜单仍展示骨架(沿用既有 UX,后续 task 5.3 在新 UI 中再决定是否拆分)。
 * - `errorMessage`:由 `state.lastError` 直接折叠,失败保留、Start 与 Success 时清空,
 *   与原始 `setErrorMessage` 调用点一一对应。
 * - `location.coordinates`:仅在 `'located'` 状态下回报缓存坐标,其它状态返回 `null`,
 *   与原 `useState<HomeLocationState>` 的语义一致。
 * @param state 当前 reducer 状态。
 * @returns 折叠后的只读视图,缺少 action handlers 字段(由 Provider 在外层补齐)。
 */
function selectHomeDataView(
  state: HomePageState,
): Omit<
  HomeDataContextValue,
  | 'closeLocationSheet'
  | 'currentSchool'
  | 'isApplyingSchool'
  | 'isLocationSheetOpen'
  | 'loadMore'
  | 'openLocationSheet'
  | 'refreshCurrentSchool'
  | 'retryFeed'
  | 'selectManualSchool'
  | 'selectNearestSchool'
  | 'setActiveCategory'
> {
  return {
    activeCategory: state.category,
    errorMessage: state.lastError?.message ?? null,
    feedItems: state.feedItems,
    hasMore: state.pagination.hasMore,
    isInitialLoading:
      state.requestStatus === 'idle' ||
      state.requestStatus === 'loading' ||
      state.requestStatus === 'refreshing',
    isLoadingMore: state.requestStatus === 'loadingMore',
    isRefreshing: state.requestStatus === 'refreshing',
    location: {
      status: state.locationStatus,
      // 与原 useState 版本对齐:`denied / failed` 时回报 `null`,其它状态回报最近一次成功
      // 定位的坐标(`idle` 时为 `null`,`locating` / `located` 时复用 `lastKnownLocation`)。
      coordinates:
        state.locationStatus === 'denied' || state.locationStatus === 'failed'
          ? null
          : state.lastKnownLocation,
    },
    rankedReviews: state.rankedReviews,
    rankedStores: state.rankedStores,
  };
}

type SnapshotFlow = 'load' | 'refresh' | 'loadMore' | 'category';

type DispatchHomeAction = (action: HomePageAction) => void;

function buildStartAction(
  flow: SnapshotFlow,
  token: number,
  category: ReviewCategoryKey,
): HomePageAction {
  switch (flow) {
    case 'load': {
      return { type: 'loadStart', token };
    }
    case 'refresh': {
      return { type: 'refreshStart', token };
    }
    case 'loadMore': {
      return { type: 'loadMoreStart', token };
    }
    case 'category': {
      return { type: 'categoryChange', token, target: category };
    }
    default: {
      const exhaustiveCheck: never = flow;
      return exhaustiveCheck;
    }
  }
}

/**
 * 抢占下一次 token 并 dispatch 对应的 Start 动作。
 *
 * 由于 React 18+ 的 dispatch 是异步生效,直接读 `stateRef.current` 不能立刻反映状态
 * 变化;这里先用纯 reducer 做一次预演来判断 Start 是否会被接受,从而决定是否真的派发
 * 后续请求。`stateRef` 同步推进到预演结果,使得在同一 microtask 内连续 startFlow 时
 * 仍能用最新 state 做决策(reducer 是纯函数,正式 dispatch commit 后会算出同样的结果)。
 * @param flow 触发的数据流类型。
 * @param category 当前选中的分类(用于构造 `categoryChange` 等动作)。
 * @param tokenRef 单飞 token 的 ref,被本函数原地推进。
 * @param stateRef 最新状态的 ref,被本函数原地推进。
 * @param dispatch 实际派发到 reducer 的 dispatch。
 * @returns `{ accepted, token }`,`accepted === false` 表示 Start 被守卫拒绝。
 */
function startFlow(
  flow: SnapshotFlow,
  category: ReviewCategoryKey,
  tokenRef: { current: number },
  stateRef: { current: HomePageState },
  dispatch: DispatchHomeAction,
): { accepted: boolean; token: number } {
  const token = tokenRef.current + 1;
  const action = buildStartAction(flow, token, category);
  const nextState = homePageReducer(stateRef.current, action);
  if (nextState.inFlightToken !== token) {
    // reducer 拒绝了 Start(单飞守卫 / 互斥规则)。
    return { accepted: false, token };
  }
  tokenRef.current = token;
  stateRef.current = nextState;
  dispatch(action);
  return { accepted: true, token };
}

function dispatchSuccessOrFailure(
  flow: SnapshotFlow,
  token: number,
  result: AuthApiResult<HomeSnapshotResponse>,
  dispatch: DispatchHomeAction,
): void {
  if (result.ok) {
    switch (flow) {
      case 'load':
      case 'category': {
        dispatch({ type: 'loadSuccess', token, payload: result.data });
        return;
      }
      case 'refresh': {
        dispatch({ type: 'refreshSuccess', token, payload: result.data });
        return;
      }
      case 'loadMore': {
        dispatch({ type: 'loadMoreSuccess', token, payload: result.data });
        return;
      }
      default: {
        const exhaustiveCheck: never = flow;
        return exhaustiveCheck;
      }
    }
  }
  switch (flow) {
    case 'load':
    case 'category': {
      dispatch({ type: 'loadFailure', token, error: result.error });
      return;
    }
    case 'refresh': {
      dispatch({ type: 'refreshFailure', token, error: result.error });
      return;
    }
    case 'loadMore': {
      dispatch({ type: 'loadMoreFailure', token, error: result.error });
      return;
    }
    default: {
      const exhaustiveCheck: never = flow;
      return exhaustiveCheck;
    }
  }
}

export function HomeDataProvider(props: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { currentSchool, isSchoolReady, updateCurrentSchool } = useCurrentSchool();
  const [state, dispatch] = useReducer(homePageReducer, initialHomePageState);
  const [isLocationSheetOpen, setLocationSheetOpen] = useState(false);
  const [isApplyingSchool, setApplyingSchool] = useState(false);

  // reducer 切片在异步流程中的最新值。每次 render 都会同步刷新到当前 state;
  // `startFlow` 在派发 Start 动作时也会用预演结果同步推进,以保证同一 microtask 内
  // 连续调用读到的都是最新切片。
  const stateRef = useRef<HomePageState>(state);
  stateRef.current = state;
  const currentSchoolRef = useRef<CurrentSchoolPreference | null>(currentSchool);
  currentSchoolRef.current = currentSchool;
  const hasInitializedSchoolRef = useRef(false);

  // token 由调用方先抢占再 dispatch,避免在 React 批处理下重复使用同一 token。
  const tokenCounterRef = useRef<number>(state.inFlightToken);

  const applyCurrentSchoolPreference = (preference: CurrentSchoolPreference): void => {
    currentSchoolRef.current = preference;
    updateCurrentSchool(preference);
  };

  /**
   * 触发一次快照请求并把结果折叠回 reducer。
   * @param args 包含数据流类型、目标分类、页码与是否重定位等参数。
   */
  const runSnapshot = async (args: {
    flow: SnapshotFlow;
    category: ReviewCategoryKey;
    page: number;
    currentSchoolId: number;
    locationResult?: HomeLocationState;
  }): Promise<void> => {
    const { accepted, token } = startFlow(
      args.flow,
      args.category,
      tokenCounterRef,
      stateRef,
      dispatch,
    );
    if (!accepted) {
      return;
    }

    const snapshotQuery = buildHomeSnapshotQuery({
      locationResult: args.locationResult,
      lastKnownLocation: stateRef.current.lastKnownLocation,
      currentSchoolId: args.currentSchoolId,
      category: args.category,
      page: args.page,
      pageSize: HOME_FEED_PAGE_SIZE,
    });
    const result = await queryClient.fetchQuery({
      queryFn: async () => {
        const snapshot = await getHomeSnapshot(snapshotQuery);
        return snapshot;
      },
      queryKey: queryKeys.homeSnapshot(snapshotQuery),
      staleTime: QUERY_STALE_TIME.homeFeed,
    });

    // reducer 内部仍会用 token 自查;这里早返回只是减少冗余 dispatch。
    if (stateRef.current.inFlightToken !== token) {
      return;
    }

    dispatchSuccessOrFailure(args.flow, token, result, dispatch);
  };
  const runSnapshotRef = useRef(runSnapshot);
  runSnapshotRef.current = runSnapshot;

  const locateNearestSchoolPreference = async (): Promise<
    | { ok: true; locationResult: HomeLocationState; preference: CurrentSchoolPreference }
    | { ok: false; locationResult: HomeLocationState; message: string }
  > => {
    dispatch({
      type: 'locationStatusChange',
      status: 'locating',
      coordinates: stateRef.current.lastKnownLocation,
    });
    const locationResult = await requestLocation();
    dispatch({
      type: 'locationStatusChange',
      status: locationResult.status,
      coordinates: locationResult.coordinates,
    });
    if (locationResult.status === 'located') {
      const coords = locationResult.coordinates;
      if (coords) {
        const nearest = await getNearestSchool({
          lng: coords.longitude,
          lat: coords.latitude,
        });
        if (nearest.ok) {
          return {
            ok: true,
            locationResult,
            preference: {
              mode: 'auto',
              schoolId: nearest.data.schoolId,
              schoolName: nearest.data.name,
              campusName: nearest.data.campusName,
              updatedAt: Date.now(),
            },
          };
        }
      }
    }
    return {
      ok: false,
      locationResult,
      message:
        locationResult.status === 'denied'
          ? appCopy.homePage.location.refreshDenied
          : appCopy.homePage.location.nearestSchoolFailed,
    };
  };

  const refreshCurrentSchool = async (options: RefreshOptions = {}): Promise<void> => {
    const preference = currentSchoolRef.current;
    if (!preference) {
      setLocationSheetOpen(true);
      return;
    }
    if (preference.mode === 'manual') {
      await runSnapshot({
        flow: 'refresh',
        category: stateRef.current.category,
        page: 1,
        currentSchoolId: preference.schoolId,
      });
      return;
    }

    const nearest = await locateNearestSchoolPreference();
    if (nearest.ok) {
      applyCurrentSchoolPreference(nearest.preference);
      await runSnapshot({
        flow: 'refresh',
        category: stateRef.current.category,
        page: 1,
        currentSchoolId: nearest.preference.schoolId,
        locationResult: nearest.locationResult,
      });
      if (!options.silent) {
        Toast.show({ content: appCopy.homePage.location.refreshSuccess });
      }
      return;
    }

    await runSnapshot({
      flow: 'refresh',
      category: stateRef.current.category,
      page: 1,
      currentSchoolId: preference.schoolId,
      locationResult: nearest.locationResult,
    });
    if (!options.silent) {
      Toast.show({ content: nearest.message });
    }
  };

  const selectNearestSchool = async (): Promise<SchoolSelectionResult> => {
    setApplyingSchool(true);
    try {
      const nearest = await locateNearestSchoolPreference();
      if (!nearest.ok) {
        return { ok: false, message: nearest.message };
      }
      applyCurrentSchoolPreference(nearest.preference);
      await runSnapshot({
        flow: 'refresh',
        category: stateRef.current.category,
        page: 1,
        currentSchoolId: nearest.preference.schoolId,
        locationResult: nearest.locationResult,
      });
      setLocationSheetOpen(false);
      return { ok: true };
    } finally {
      setApplyingSchool(false);
    }
  };

  const selectManualSchool = async (school: SchoolOption): Promise<SchoolSelectionResult> => {
    const preference: CurrentSchoolPreference = {
      mode: 'manual',
      schoolId: school.id,
      schoolName: school.name,
      updatedAt: Date.now(),
    };
    applyCurrentSchoolPreference(preference);
    await runSnapshot({
      flow: 'refresh',
      category: stateRef.current.category,
      page: 1,
      currentSchoolId: school.id,
    });
    setLocationSheetOpen(false);
    return { ok: true };
  };

  const retryFeed = (): void => {
    const preference = currentSchoolRef.current;
    if (!preference) {
      setLocationSheetOpen(true);
      return;
    }
    void runSnapshotRef.current({
      flow: 'load',
      category: stateRef.current.category,
      page: 1,
      currentSchoolId: preference.schoolId,
    });
  };

  const loadMore = (): void => {
    if (stateRef.current.requestStatus !== 'ready' || !stateRef.current.pagination.hasMore) {
      return;
    }
    const schoolId = currentSchoolRef.current?.schoolId;
    if (!schoolId) {
      setLocationSheetOpen(true);
      return;
    }
    void runSnapshot({
      flow: 'loadMore',
      category: stateRef.current.category,
      page: stateRef.current.pagination.page + 1,
      currentSchoolId: schoolId,
    });
  };

  const setActiveCategory = (category: ReviewCategoryKey): void => {
    if (category === stateRef.current.category) {
      return;
    }
    const schoolId = currentSchoolRef.current?.schoolId;
    if (!schoolId) {
      setLocationSheetOpen(true);
      return;
    }
    void runSnapshot({
      flow: 'category',
      category,
      page: 1,
      currentSchoolId: schoolId,
    });
  };

  useEffect(() => {
    if (!isSchoolReady || hasInitializedSchoolRef.current) {
      return;
    }
    hasInitializedSchoolRef.current = true;
    const preference = currentSchoolRef.current;
    if (!preference) {
      setLocationSheetOpen(true);
      return;
    }
    void runSnapshotRef.current({
      flow: 'load',
      category: stateRef.current.category,
      page: 1,
      currentSchoolId: preference.schoolId,
    });
  }, [currentSchool, isSchoolReady]);

  return (
    <HomeDataContext
      value={{
        ...selectHomeDataView(state),
        currentSchool,
        isApplyingSchool,
        isLocationSheetOpen,
        closeLocationSheet: () => {
          setLocationSheetOpen(false);
        },
        loadMore,
        openLocationSheet: () => {
          setLocationSheetOpen(true);
        },
        refreshCurrentSchool,
        retryFeed,
        selectManualSchool,
        selectNearestSchool,
        setActiveCategory,
      }}
    >
      {props.children}
    </HomeDataContext>
  );
}

export function useHomeData(): HomeDataContextValue {
  const ctx = useContext(HomeDataContext);
  if (!ctx) {
    throw new Error('useHomeData must be used within HomeDataProvider');
  }
  return ctx;
}
