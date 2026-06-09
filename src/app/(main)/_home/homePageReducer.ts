import type { AuthError } from '@/types/auth';
import type {
  HomePagination,
  HomeSnapshotQuery,
  HomeSnapshotResponse,
  RankedReview,
  RankedStore,
  ReviewCategoryKey,
  ReviewFeedItem,
} from '@/types/home';
import type { HomeCoordinates, HomeLocationState, HomeLocationStatus } from './home-location';

/**
 * 首页客户端的纯状态机模块。
 *
 * 本模块由 `HomeDataContext` 在内部使用 `useReducer` 装载,负责把「首屏 / 下拉刷新 /
 * 触底加载 / 切换分类 / 定位状态变化 / 重试」六种事件折叠为一个可被属性测试稳定覆盖
 * 的状态切片。reducer 不直接发起任何网络请求,所有副作用都由 `HomeDataContext` 完成。
 *
 * 设计要点(对应 design.md「Home Page Client」节):
 * - `requestStatus` 与 `locationStatus` 是两个并行但互不替代的维度;`loading / empty /
 *   error` 三者在同一时刻互斥(Property 25)。
 * - 「Start」类型动作在被接受时递增 `inFlightToken`;`Success / Failure` 类型动作必须
 *   携带触发它的 token,与 `state.inFlightToken` 不一致则直接丢弃(单飞守卫,Property 17)。
 * - 失败动作不变更 `feedItems / rankedStores / rankedReviews`(Property 18);
 *   加载更多失败不变更 `pagination`(Property 22);`endOfList` 后忽略加载更多(Property 21)。
 * - `target === current` 的 `categoryChange` 不触发新请求(Property 23)。
 */

/** 首屏分页规模。所有数据流均以 `pageSize = 20` 调用快照接口。 */
export const HOME_FEED_PAGE_SIZE = 20;

/** 信息流合并模式。`'append'` 用于触底加载,`'replace'` 用于首屏 / 刷新 / 切分类。 */
type HomeFeedMergeMode = 'append' | 'replace';

/**
 * 信息流分页合并的权威实现。
 *
 * - `'append'` 模式下,合并后的长度等于 `currentItems.length + nextItems.length`(Property 19)。
 * - `'replace'` 模式下,合并后的长度等于 `nextItems.length`(Property 20)。
 *
 * 该函数对入参做浅复制,不修改 `currentItems` 或 `nextItems`。
 * @param currentItems 合并前的列表(通常是 `state.feedItems`)。
 * @param nextItems 本次响应返回的新一页条目。
 * @param mode 合并模式;`'append'` 用于触底加载,`'replace'` 用于首屏 / 刷新 / 切分类。
 * @returns 合并后的新数组;原数组保持不变。
 */
export function mergeHomeFeedPage<T extends Pick<ReviewFeedItem, 'id'>>(
  currentItems: T[],
  nextItems: T[],
  mode: HomeFeedMergeMode,
): T[] {
  return mode === 'replace' ? nextItems : [...currentItems, ...nextItems];
}

/** `buildHomeSnapshotQuery` 的入参形状。 */
type BuildHomeSnapshotQueryArgs = {
  /**
   * 本次定位的结果。`undefined` 表示本次数据流不重定位(例如触底加载、切分类),
   * 此时直接走 `lastKnownLocation` 兜底。
   */
  locationResult?: HomeLocationState;
  /** 上一次成功定位的坐标缓存,无则为 `null`。 */
  lastKnownLocation: HomeCoordinates | null;
  /** 当前学校 ID。`null` 表示尚未选择学校。 */
  currentSchoolId?: number | null;
  category: ReviewCategoryKey;
  page: number;
  pageSize: number;
};

/**
 * 推荐入口:为下一次快照请求构造 `HomeSnapshotQuery`。
 *
 * 兜底坐标决策(Property 16):
 *   1. `locationResult.status === 'located'` 且坐标存在 → 使用本次定位坐标。
 *   2. 否则,`lastKnownLocation !== null` → 使用上次成功定位的坐标。
 *   3. 否则,省略 `latitude` / `longitude`,由后端 / mock 返回 `'default'` 位置。
 *
 * 其它字段(`dishCategory` / `page` / `pageSize`)始终透传给入参,由 adapter 做最终清洗。
 * @param args 包含本次定位结果、上次成功定位、当前分类、目标分页等字段。
 * @returns 已就绪的 `HomeSnapshotQuery`,可直接传入 `getHomeSnapshot`。
 */
export function buildHomeSnapshotQuery(args: BuildHomeSnapshotQueryArgs): HomeSnapshotQuery {
  const coords =
    args.locationResult?.status === 'located' && args.locationResult.coordinates
      ? args.locationResult.coordinates
      : args.lastKnownLocation;

  return {
    ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
    ...(args.currentSchoolId ? { schoolId: args.currentSchoolId } : {}),
    dishCategory: args.category,
    page: args.page,
    pageSize: args.pageSize,
  };
}

/**
 * 首页的主请求状态。`locationStatus` 与之正交,描述定位维度。
 *
 * - `idle`:尚未发起首屏请求。
 * - `loading`:首屏 / 切分类 / 重试触发的全屏加载。
 * - `refreshing`:下拉刷新进行中。
 * - `loadingMore`:触底加载下一页进行中。
 * - `ready`:有数据可展示,可继续触底或刷新。
 * - `empty`:成功响应但 `feedItems` 为空。
 * - `error`:首屏 / 切分类 / 重试失败。
 * - `endOfList`:触底加载耗尽分页。
 */
export type HomePageRequestStatus =
  | 'idle'
  | 'loading'
  | 'refreshing'
  | 'loadingMore'
  | 'ready'
  | 'empty'
  | 'error'
  | 'endOfList';

export type HomePageState = {
  requestStatus: HomePageRequestStatus;
  locationStatus: HomeLocationStatus;
  category: ReviewCategoryKey;
  pagination: HomePagination;
  feedItems: ReviewFeedItem[];
  rankedStores: RankedStore[];
  rankedReviews: RankedReview[];
  /** 上一次成功定位的坐标。`null` 表示尚未取得过任何成功定位。 */
  lastKnownLocation: HomeCoordinates | null;
  /**
   * 单飞 token。每次接受 Start 类型动作时递增;Success / Failure 携带触发它的 token,
   * 与本字段不一致即视为过期响应,reducer 直接丢弃(返回原 state)。
   */
  inFlightToken: number;
  lastError: AuthError | null;
};

const DEFAULT_PAGINATION: HomePagination = {
  page: 1,
  pageSize: HOME_FEED_PAGE_SIZE,
  total: 0,
  hasMore: false,
};

export const initialHomePageState: HomePageState = {
  requestStatus: 'idle',
  locationStatus: 'idle',
  category: 'overall',
  pagination: DEFAULT_PAGINATION,
  feedItems: [],
  rankedStores: [],
  rankedReviews: [],
  lastKnownLocation: null,
  inFlightToken: 0,
  lastError: null,
};

/**
 * 首页客户端可派发的全部动作。
 *
 * 命名约定:
 * - `Start`:发起一次请求;接受时递增 `inFlightToken`。
 * - `Success` / `Failure`:请求结束后,带回触发它的 token。
 * - `categoryChange` / `locationStatusChange` / `retry`:分别表达「切分类意图」「定位回报」
 *   「重试入口」三种横切事件。
 */
export type HomePageAction =
  | { type: 'loadStart'; token: number }
  | { type: 'loadSuccess'; token: number; payload: HomeSnapshotResponse }
  | { type: 'loadFailure'; token: number; error: AuthError }
  | { type: 'refreshStart'; token: number }
  | { type: 'refreshSuccess'; token: number; payload: HomeSnapshotResponse }
  | { type: 'refreshFailure'; token: number; error: AuthError }
  | { type: 'loadMoreStart'; token: number }
  | { type: 'loadMoreSuccess'; token: number; payload: HomeSnapshotResponse }
  | { type: 'loadMoreFailure'; token: number; error: AuthError }
  | { type: 'categoryChange'; token: number; target: ReviewCategoryKey }
  | {
      type: 'locationStatusChange';
      status: HomeLocationStatus;
      coordinates: HomeCoordinates | null;
    }
  | { type: 'retry'; token: number };

/**
 * 计算 replace 模式(首屏 / 刷新 / 切分类)成功后的下一个 `requestStatus`。
 *
 * - `feedItems.length === 0` → `'empty'`(Property 25 通过 union 互斥保证)。
 * - 否则进入 `'ready'`,即使 `pagination.hasMore === false`(等待用户触底或下次刷新)。
 * @param feedItemsLength replace 后列表长度。
 * @returns `'empty'` 或 `'ready'`。
 */
function deriveStatusAfterReplace(feedItemsLength: number): HomePageRequestStatus {
  return feedItemsLength === 0 ? 'empty' : 'ready';
}

/**
 * 计算 append 模式(触底加载)成功后的下一个 `requestStatus`。
 *
 * - `pagination.hasMore === true` → `'ready'`,允许后续继续触底。
 * - 否则 → `'endOfList'`(Property 21 后续 `loadMore` 一律忽略)。
 * @param hasMore 当前响应返回的 `pagination.hasMore`。
 * @returns `'ready'` 或 `'endOfList'`。
 */
function deriveStatusAfterAppend(hasMore: boolean): HomePageRequestStatus {
  return hasMore ? 'ready' : 'endOfList';
}

/**
 * 计算 refresh / loadMore 失败后的下一个 `requestStatus`。
 *
 * 失败语义不破坏旧列表与旧榜单(Property 18 / 22),因此 `requestStatus` 也按当前列表
 * 与分页推导:
 * - 列表为空 → `'error'`(无可见内容可保留,需展示错误态)。
 * - 列表非空且 `hasMore === false` → `'endOfList'`(保留耗尽语义)。
 * - 否则 → `'ready'`(用户可继续浏览,UI 通过 `lastError` 决定是否提示)。
 * @param feedItemsLength 失败发生时的列表长度。
 * @param hasMore 失败发生时的 `pagination.hasMore`。
 * @returns `'error'` / `'ready'` / `'endOfList'` 之一。
 */
function deriveStatusAfterSoftFailure(
  feedItemsLength: number,
  hasMore: boolean,
): HomePageRequestStatus {
  if (feedItemsLength === 0) {
    return 'error';
  }
  return hasMore ? 'ready' : 'endOfList';
}

/**
 * 仅当 `action.token` 与 `state.inFlightToken` 一致时,才认为响应/失败回执是「最新一次」。
 *
 * 这是单飞守卫的兜底:即使上层 `HomeDataContext` 自己用 ref 比对了 token,reducer 仍
 * 在此守住,确保属性测试中针对过期 token 的 dispatch 一律被丢弃。
 * @param state 当前 reducer 状态。
 * @param token 携带在 Success / Failure 动作中的 token。
 * @returns `true` 表示 token 仍是最新一次,可继续应用动作。
 */
function isFreshToken(state: HomePageState, token: number): boolean {
  return state.inFlightToken === token;
}

/**
 * 处理 `loadStart` / `retry`:`refreshing` / `loadingMore` / `loading` 状态下忽略,否则进入 `'loading'`。
 * @param state 当前状态。
 * @param token 本次 Start 动作分配的 token。
 * @returns 下一状态。
 */
function reduceLoadStart(state: HomePageState, token: number): HomePageState {
  if (
    state.requestStatus === 'loading' ||
    state.requestStatus === 'refreshing' ||
    state.requestStatus === 'loadingMore'
  ) {
    return state;
  }
  return {
    ...state,
    requestStatus: 'loading',
    inFlightToken: token,
    lastError: null,
  };
}

/**
 * 处理 `loadSuccess` / `refreshSuccess`:replace 模式应用响应内容,刷新榜单与分页。
 * @param state 当前状态。
 * @param token 触发该响应的 token。
 * @param payload 后端 / mock 返回的快照。
 * @returns 下一状态。
 */
function reduceReplaceSuccess(
  state: HomePageState,
  token: number,
  payload: HomeSnapshotResponse,
): HomePageState {
  if (!isFreshToken(state, token)) {
    return state;
  }
  const feedItems = mergeHomeFeedPage(state.feedItems, payload.feedItems, 'replace');
  return {
    ...state,
    requestStatus: deriveStatusAfterReplace(feedItems.length),
    pagination: payload.pagination,
    feedItems,
    rankedStores: payload.rankedStores,
    rankedReviews: payload.rankedReviews,
    lastError: null,
  };
}

/**
 * 处理 `refreshStart`:`refreshing` / `loading` 时忽略,否则进入 `'refreshing'`。
 * @param state 当前状态。
 * @param token 本次 Start 动作分配的 token。
 * @returns 下一状态。
 */
function reduceRefreshStart(state: HomePageState, token: number): HomePageState {
  if (state.requestStatus === 'refreshing' || state.requestStatus === 'loading') {
    return state;
  }
  return {
    ...state,
    requestStatus: 'refreshing',
    inFlightToken: token,
    lastError: null,
  };
}

/**
 * 处理 `loadMoreStart`:`endOfList` 且无更多 → 忽略;非 `ready` 或无更多 → 忽略;否则进入 `'loadingMore'`。
 * @param state 当前状态。
 * @param token 本次 Start 动作分配的 token。
 * @returns 下一状态。
 */
function reduceLoadMoreStart(state: HomePageState, token: number): HomePageState {
  if (state.requestStatus === 'endOfList' && !state.pagination.hasMore) {
    return state;
  }
  if (state.requestStatus !== 'ready' || !state.pagination.hasMore) {
    return state;
  }
  return {
    ...state,
    requestStatus: 'loadingMore',
    inFlightToken: token,
    lastError: null,
  };
}

/**
 * 处理 `loadMoreSuccess`:append 模式应用新一页,榜单不变。
 * @param state 当前状态。
 * @param token 触发该响应的 token。
 * @param payload 后端 / mock 返回的快照。
 * @returns 下一状态。
 */
function reduceLoadMoreSuccess(
  state: HomePageState,
  token: number,
  payload: HomeSnapshotResponse,
): HomePageState {
  if (!isFreshToken(state, token)) {
    return state;
  }
  const feedItems = mergeHomeFeedPage(state.feedItems, payload.feedItems, 'append');
  return {
    ...state,
    requestStatus: deriveStatusAfterAppend(payload.pagination.hasMore),
    pagination: payload.pagination,
    feedItems,
    // 触底加载不影响榜单(design.md path C)。
    lastError: null,
  };
}

/**
 * 处理软失败动作(`refreshFailure` / `loadMoreFailure`):保留旧列表 / 旧榜单 / 旧分页,仅写入错误。
 * @param state 当前状态。
 * @param token 触发该失败的 token。
 * @param error 归一后的错误对象。
 * @returns 下一状态。
 */
function reduceSoftFailure(state: HomePageState, token: number, error: AuthError): HomePageState {
  if (!isFreshToken(state, token)) {
    return state;
  }
  return {
    ...state,
    requestStatus: deriveStatusAfterSoftFailure(state.feedItems.length, state.pagination.hasMore),
    lastError: error,
  };
}

/**
 * 处理 `categoryChange`:`target === current` 或 `loading` 时忽略,否则进入 `'loading'` 并切换分类。
 * @param state 当前状态。
 * @param token 本次 Start 动作分配的 token。
 * @param target 用户点击的目标分类。
 * @returns 下一状态。
 */
function reduceCategoryChange(
  state: HomePageState,
  token: number,
  target: ReviewCategoryKey,
): HomePageState {
  if (target === state.category) {
    return state;
  }
  if (state.requestStatus === 'loading') {
    return state;
  }
  return {
    ...state,
    category: target,
    requestStatus: 'loading',
    inFlightToken: token,
    lastError: null,
  };
}

/**
 * 处理 `locationStatusChange`:仅更新 `locationStatus` 与(成功定位时)`lastKnownLocation`。
 * @param state 当前状态。
 * @param status helper 回报的最新定位状态。
 * @param coordinates `'located'` 时为本次成功坐标,其它状态为 `null`。
 * @returns 下一状态。
 */
function reduceLocationStatusChange(
  state: HomePageState,
  status: HomeLocationStatus,
  coordinates: HomeCoordinates | null,
): HomePageState {
  const nextLastKnown =
    status === 'located' && coordinates !== null ? coordinates : state.lastKnownLocation;
  return {
    ...state,
    locationStatus: status,
    lastKnownLocation: nextLastKnown,
  };
}

/**
 * 首页客户端的纯状态机实现。每个 case 委托到对应的 `reduceXxx` helper,以便在
 * 单测中更精细地覆盖每条分支。
 * @param state 当前状态。
 * @param action 待应用的动作。
 * @returns 下一状态;reducer 不会抛错或写入外部副作用。
 */
export function homePageReducer(state: HomePageState, action: HomePageAction): HomePageState {
  switch (action.type) {
    case 'loadStart':
    case 'retry': {
      return reduceLoadStart(state, action.token);
    }

    case 'loadSuccess': {
      return reduceReplaceSuccess(state, action.token, action.payload);
    }

    case 'loadFailure': {
      if (!isFreshToken(state, action.token)) {
        return state;
      }
      // Property 18: 失败时 `feedItems / rankedStores / rankedReviews` 不变。
      return {
        ...state,
        requestStatus: 'error',
        lastError: action.error,
      };
    }

    case 'refreshStart': {
      return reduceRefreshStart(state, action.token);
    }

    case 'refreshSuccess': {
      return reduceReplaceSuccess(state, action.token, action.payload);
    }

    case 'refreshFailure': {
      return reduceSoftFailure(state, action.token, action.error);
    }

    case 'loadMoreStart': {
      return reduceLoadMoreStart(state, action.token);
    }

    case 'loadMoreSuccess': {
      return reduceLoadMoreSuccess(state, action.token, action.payload);
    }

    case 'loadMoreFailure': {
      return reduceSoftFailure(state, action.token, action.error);
    }

    case 'categoryChange': {
      return reduceCategoryChange(state, action.token, action.target);
    }

    case 'locationStatusChange': {
      return reduceLocationStatusChange(state, action.status, action.coordinates);
    }

    default: {
      // 穷尽性检查:任意新增 action 类型必须在编译期被覆盖。
      const exhaustiveCheck: never = action;
      return exhaustiveCheck;
    }
  }
}
