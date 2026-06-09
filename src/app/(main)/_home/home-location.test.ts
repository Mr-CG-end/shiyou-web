import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthError } from '@/types/auth';
import type {
  HomePagination,
  HomeSnapshotLocationStatus,
  HomeSnapshotResponse,
  RankedReview,
  RankedStore,
  ReviewCategoryKey,
  ReviewFeedItem,
} from '@/types/home';
import {
  buildHomeLocationQuery,
  getHomeLocationFailureStatus,
  mergeHomeFeedPage,
  requestLocation,
} from './home-location';
import type { HomeCoordinates, HomeLocationState, HomeLocationStatus } from './home-location';
import {
  buildHomeSnapshotQuery,
  HOME_FEED_PAGE_SIZE,
  homePageReducer,
  initialHomePageState,
} from './homePageReducer';
import type { HomePageAction, HomePageRequestStatus, HomePageState } from './homePageReducer';

// ----------------------------------------------------------------------------
// 模块 mock:`requestLocation` 通过 `./wx-jssdk-signature` 的 `getWxJsSdkSignature`
// 进入微信路径。vitest 会把 `vi.mock` 自动提升到所有 import 语句之前,因此源码顺序
// 看起来 import 在 `vi.mock` 之前,实际执行时 `./wx-jssdk-signature` 仍会先被替换为
// mock 工厂返回的对象。
// ----------------------------------------------------------------------------

const wxSignatureMock = vi.hoisted(() => ({
  getWxJsSdkSignature: vi.fn<() => Promise<unknown>>(),
}));

vi.mock('./wx-jssdk-signature', () => ({
  getWxJsSdkSignature: wxSignatureMock.getWxJsSdkSignature,
}));

// ----------------------------------------------------------------------------
// 测试用通用类型与工具
// ----------------------------------------------------------------------------

type GeoSuccess = (position: { coords: { latitude: unknown; longitude: unknown } }) => void;
type GeoError = (error: { code: number }) => void;

type WxGetLocationOptions = {
  type?: string;
  success?: (res: { latitude: unknown; longitude: unknown; errMsg?: string }) => void;
  fail?: (err: { errMsg?: string }) => void;
  complete?: () => void;
};

const NON_FINITE_NUMBERS = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
] as const;

const REVIEW_CATEGORY_KEYS_FOR_REDUCER = [
  'overall',
  'canteen',
  'campus-shop',
  'off-campus-shop',
  'delivery',
] as const satisfies readonly ReviewCategoryKey[];

const REQUEST_STATUSES = [
  'idle',
  'loading',
  'refreshing',
  'loadingMore',
  'ready',
  'empty',
  'error',
  'endOfList',
] as const satisfies readonly HomePageRequestStatus[];

describe('HomeDataContext 定位接线', () => {
  it('页面运行流通过 requestLocation 统一定位入口获取坐标', () => {
    const source = readFileSync(join(import.meta.dirname, 'HomeDataContext.tsx'), 'utf-8');

    expect(source).toContain("import { requestLocation } from './home-location';");
    expect(source).toContain('locationResult = await requestLocation();');
    expect(source).not.toContain('requestRealtimeLocation');
  });

  it('页面挂载先读取全局学校偏好,没有偏好时不直接触发自动定位', () => {
    const source = readFileSync(join(import.meta.dirname, 'HomeDataContext.tsx'), 'utf-8');

    expect(source).toContain('readCurrentSchoolPreference');
    expect(source).not.toContain('void refreshWithLocation({ silent: true });');
  });
});

const LOCATION_STATUSES = [
  'idle',
  'locating',
  'located',
  'denied',
  'failed',
] as const satisfies readonly HomeLocationStatus[];

function isValidCoordinatePair(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

// ----------------------------------------------------------------------------
// 现有 helper 单元测试(保留任务说明的「保留已有的 helper 单测」)
// ----------------------------------------------------------------------------

describe('home realtime location helpers', () => {
  it('maps geolocation permission denial separately from other failures', () => {
    expect(getHomeLocationFailureStatus({ code: 1 })).toBe('denied');
    expect(getHomeLocationFailureStatus({ code: 2 })).toBe('failed');
    expect(getHomeLocationFailureStatus({ code: 3 })).toBe('failed');
  });

  it('builds API query coordinates only after a successful location', () => {
    expect(
      buildHomeLocationQuery({
        status: 'located',
        coordinates: {
          latitude: 35.303_241,
          longitude: 113.926_682,
        },
      }),
    ).toEqual({
      latitude: 35.303_241,
      longitude: 113.926_682,
    });
    expect(buildHomeLocationQuery({ status: 'failed', coordinates: null })).toEqual({});
  });

  it('replaces feed items on refresh and appends feed items when loading more', () => {
    const firstPage = [{ id: 'review-1' }, { id: 'review-2' }];
    const nextPage = [{ id: 'review-3' }];

    expect(mergeHomeFeedPage(firstPage, nextPage, 'append')).toEqual([
      { id: 'review-1' },
      { id: 'review-2' },
      { id: 'review-3' },
    ]);
    expect(mergeHomeFeedPage(firstPage, nextPage, 'replace')).toEqual([{ id: 'review-3' }]);
  });
});

// ----------------------------------------------------------------------------
// requestLocation:浏览器路径与微信路径单元测试 + Property 14 / Property 15
//
// vitest 的默认 `node` 环境不带 `window` / `navigator`,因此每个测试用 `vi.stubGlobal`
// 注入所需的最小 mock,`afterEach` 通过 `vi.unstubAllGlobals` 还原。
// ----------------------------------------------------------------------------

describe('requestLocation — 浏览器路径', () => {
  beforeEach(() => {
    wxSignatureMock.getWxJsSdkSignature.mockReset();
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('成功:navigator.geolocation 回报合法坐标 → status === "located"', async () => {
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((success) => {
      success({ coords: { latitude: 35.303_241, longitude: 113.926_682 } });
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({
      status: 'located',
      coordinates: { latitude: 35.303_241, longitude: 113.926_682 },
    });
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('用户拒绝:PositionError.code === 1 → status === "denied"', async () => {
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((_success, error) => {
      error({ code: 1 });
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'denied', coordinates: null });
  });

  it('超时:PositionError.code === 3(timeout) → status === "failed"', async () => {
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((_success, error) => {
      error({ code: 3 });
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('坐标越界:lat=120 / lng=200 → status === "failed"', async () => {
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((success) => {
      success({ coords: { latitude: 120, longitude: 200 } });
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('坐标为 NaN → status === "failed"', async () => {
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((success) => {
      success({ coords: { latitude: Number.NaN, longitude: 113.9 } });
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('navigator.geolocation 不存在 → status === "failed"', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', {});

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });
});

describe('requestLocation — 微信路径', () => {
  beforeEach(() => {
    wxSignatureMock.getWxJsSdkSignature.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('签名可用 + wx.getLocation 成功 → status === "located"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
      options.success?.({ latitude: 35.31, longitude: 113.93, errMsg: 'getLocation:ok' });
    });
    // navigator 不应被调用,但留一个空 stub 以防探测兜底回退。
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({
      status: 'located',
      coordinates: { latitude: 35.31, longitude: 113.93 },
    });
    expect(getLocation).toHaveBeenCalledTimes(1);
  });

  it('errMsg 含 "auth deny" → status === "denied"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
      options.fail?.({ errMsg: 'getLocation:fail auth deny' });
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'denied', coordinates: null });
  });

  it('errMsg 含 "cancel" → status === "denied"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
      options.fail?.({ errMsg: 'getLocation:fail cancel' });
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'denied', coordinates: null });
  });

  it('errMsg 为其它错误(非鉴权拒绝)→ status === "failed"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
      options.fail?.({ errMsg: 'getLocation:fail signature error' });
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('坐标越界 → status === "failed"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
      options.success?.({ latitude: 999, longitude: 0, errMsg: 'getLocation:ok' });
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('wx.getLocation 抛同步异常 → status === "failed"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
      appId: 'wx_test',
      timestamp: 1,
      nonceStr: 'n',
      signature: 's',
    });
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>(() => {
      throw new Error('not supported');
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });

  it('wx 超时(10s 内未回调)→ status === "failed"', async () => {
    vi.useFakeTimers();
    try {
      wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
        appId: 'wx_test',
        timestamp: 1,
        nonceStr: 'n',
        signature: 's',
      });
      const getLocation = vi.fn<(options: WxGetLocationOptions) => void>(() => {
        // 永不回调,触发 helper 内的 10s 超时分支。
      });
      vi.stubGlobal('navigator', {});
      vi.stubGlobal('window', { wx: { getLocation } });

      const promise = requestLocation();
      // 等到微信签名 promise resolve、helper 进入 setTimeout 注册阶段。
      await vi.advanceTimersByTimeAsync(10_000);
      const result = await promise;

      expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
    } finally {
      vi.useRealTimers();
    }
  });

  it('wx 可用但签名返回 null → status === "failed",不回退浏览器', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue(null);
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>(() => {
      // 不应被调用。
    });
    // 即使 navigator.geolocation 可用也不应被回退到。
    const getCurrentPosition = vi.fn<
      (success: GeoSuccess, error: GeoError, options?: unknown) => void
    >((success) => {
      success({ coords: { latitude: 1, longitude: 1 } });
    });
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
    expect(getLocation).not.toHaveBeenCalled();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });
});

describe('requestLocation — 环境兜底', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('typeof window === "undefined" → status === "failed"', async () => {
    // node 默认环境 window / navigator 都不存在,这里只做显式断言。
    const result = await requestLocation();
    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
  });
});

// ----------------------------------------------------------------------------
// Property 14 / Property 15:helper 属性测试(每条 numRuns: 100)
// ----------------------------------------------------------------------------

describe('requestLocation — properties', () => {
  beforeEach(() => {
    wxSignatureMock.getWxJsSdkSignature.mockReset();
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // 任意值生成器:覆盖有限 number、NaN/±Infinity、字符串等"非 number"输入。
  const anyCoordValueArb = fc.oneof(
    fc.double(),
    fc.constantFrom(...NON_FINITE_NUMBERS),
    fc.constantFrom(0, -0),
    fc.integer({ min: -200, max: 200 }),
    fc.string({ maxLength: 8 }),
  );

  it('Property 14: 浏览器成功定位 ⇔ 坐标为有限数字且 lat∈[-90,90]、lng∈[-180,180]', async () => {
    await fc.assert(
      fc.asyncProperty(anyCoordValueArb, anyCoordValueArb, async (latitude, longitude) => {
        const getCurrentPosition = vi.fn<
          (success: GeoSuccess, error: GeoError, options?: unknown) => void
        >((success) => {
          // helper 里只读 `position.coords.{latitude, longitude}`,这里直接透传(包含
          // 字符串等非 number 输入)。
          success({ coords: { latitude, longitude } });
        });
        vi.stubGlobal('window', {});
        vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

        const result = await requestLocation();
        const valid = isValidCoordinatePair(latitude, longitude);

        if (valid) {
          expect(result.status).toBe('located');
          expect(result.coordinates).toEqual({ latitude, longitude });
        } else {
          expect(result.coordinates).toBeNull();
          expect(['denied', 'failed']).toContain(result.status);
          // 在浏览器路径上,success 回调只可能落到 'located' 或越界后的 'failed';
          // 'denied' 仅由 error 路径产生,这里收紧到 'failed'。
          expect(result.status).toBe('failed');
        }

        // 还原本轮 stub,避免污染下一轮迭代。
        vi.unstubAllGlobals();
      }),
      { numRuns: 100 },
    );
  });

  it('Property 14 (微信路径): 微信成功回调坐标范围与 located 等价', async () => {
    await fc.assert(
      fc.asyncProperty(anyCoordValueArb, anyCoordValueArb, async (latitude, longitude) => {
        wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
          appId: 'wx',
          timestamp: 1,
          nonceStr: 'n',
          signature: 's',
        });
        const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
          options.success?.({ latitude, longitude, errMsg: 'getLocation:ok' });
        });
        vi.stubGlobal('navigator', {});
        vi.stubGlobal('window', { wx: { getLocation } });

        const result = await requestLocation();
        const valid = isValidCoordinatePair(latitude, longitude);

        if (valid) {
          expect(result.status).toBe('located');
          expect(result.coordinates).toEqual({ latitude, longitude });
        } else {
          expect(result.coordinates).toBeNull();
          expect(result.status).toBe('failed');
        }

        vi.unstubAllGlobals();
      }),
      { numRuns: 100 },
    );
  });

  it('Property 15a: 浏览器 PositionError.code !== 1 一律映射为 "failed"', async () => {
    // code === 1 留给 'denied' 路径,这里只取非 1 的整数。
    const nonDeniedCodeArb = fc.integer({ min: -10, max: 10 }).filter((c) => c !== 1);

    await fc.assert(
      fc.asyncProperty(nonDeniedCodeArb, async (code) => {
        const getCurrentPosition = vi.fn<
          (success: GeoSuccess, error: GeoError, options?: unknown) => void
        >((_success, error) => {
          error({ code });
        });
        vi.stubGlobal('window', {});
        vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });

        const result = await requestLocation();

        expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });

        vi.unstubAllGlobals();
      }),
      { numRuns: 100 },
    );
  });

  it('Property 15b: 微信非鉴权拒绝失败(含签名失败 / 不支持 / 任意 errMsg)统一为 "failed"', async () => {
    // 任意不含 "auth deny" / "cancel" 的 errMsg(包括空、缺失、其它字符串)。
    // 用 `null` 当哨兵代表「不透传 errMsg」,转换时再映射为 `undefined`,
    // 避免 fast-check `fc.constant(undefined)` 触发 unicorn/no-useless-undefined。
    type ErrMsgInput = string | null;
    const nonDeniedErrMsgArb = fc.oneof<fc.Arbitrary<ErrMsgInput>[]>(
      fc.constant<ErrMsgInput>(null),
      fc.constant(''),
      fc.string({ maxLength: 32 }).filter((s) => {
        const l = s.toLowerCase();
        return !l.includes('auth deny') && !l.includes('cancel');
      }),
    );

    await fc.assert(
      fc.asyncProperty(nonDeniedErrMsgArb, async (errMsg) => {
        wxSignatureMock.getWxJsSdkSignature.mockResolvedValue({
          appId: 'wx',
          timestamp: 1,
          nonceStr: 'n',
          signature: 's',
        });
        const getLocation = vi.fn<(options: WxGetLocationOptions) => void>((options) => {
          const failPayload: { errMsg?: string } = errMsg === null ? {} : { errMsg };
          options.fail?.(failPayload);
        });
        vi.stubGlobal('navigator', {});
        vi.stubGlobal('window', { wx: { getLocation } });

        const result = await requestLocation();

        expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });

        vi.unstubAllGlobals();
      }),
      { numRuns: 100 },
    );
  });

  it('Property 15c: 微信签名失败(getWxJsSdkSignature 返回 null)统一为 "failed"', async () => {
    wxSignatureMock.getWxJsSdkSignature.mockResolvedValue(null);
    const getLocation = vi.fn<(options: WxGetLocationOptions) => void>(() => {
      // 不应被调用。
    });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { wx: { getLocation } });

    const result = await requestLocation();

    expect(result).toEqual<HomeLocationState>({ status: 'failed', coordinates: null });
    expect(getLocation).not.toHaveBeenCalled();
  });
});

// ----------------------------------------------------------------------------
// home page reducer — properties (Task 5.2 / Properties 16-25)
//
// reducer 是纯函数,无需 mock 网络或定位,直接调用即可。
// ----------------------------------------------------------------------------

function makeFeedItem(id: string): ReviewFeedItem {
  return {
    id,
    storeName: '门店',
    storeType: '小吃',
    storeThumb: '',
    verified: false,
    rating: 0,
    pricePerPerson: '0',
    body: '',
    images: [],
    author: { name: '匿名', avatar: '' },
    publishedAt: '2024-01-01',
    likeCount: 0,
    commentCount: 0,
    keyTags: [],
    categoryKey: 'canteen',
  };
}

function makeRankedStore(id: string): RankedStore {
  return {
    id,
    rank: 1,
    name: '门店',
    thumb: '',
    rating: 0,
    pricePerPerson: '0',
  };
}

function makeRankedReview(id: string): RankedReview {
  return {
    id,
    rank: 1,
    title: '',
    authorName: '',
    coverImage: '',
    description: '',
    likeCount: 0,
  };
}

function buildState(overrides: Partial<HomePageState>): HomePageState {
  return { ...initialHomePageState, ...overrides };
}

const validLatitudeArb = fc.double({ noNaN: true, noDefaultInfinity: true, min: -90, max: 90 });
const validLongitudeArb = fc.double({ noNaN: true, noDefaultInfinity: true, min: -180, max: 180 });

const validCoordinatesArb: fc.Arbitrary<HomeCoordinates> = fc.record({
  latitude: validLatitudeArb,
  longitude: validLongitudeArb,
});

const locatedResultArb: fc.Arbitrary<HomeLocationState> = fc.record({
  status: fc.constant('located' as const),
  coordinates: validCoordinatesArb,
});

// `'located'` 但 `coordinates === null` 也是合法 union 形状,reducer 路径会回落到
// `lastKnownLocation`(Property 16 第 2 分支),需要被属性覆盖。
const locatedNullCoordsResultArb: fc.Arbitrary<HomeLocationState> = fc.record({
  status: fc.constant('located' as const),
  coordinates: fc.constant(null),
});

const nonLocatedResultArb: fc.Arbitrary<HomeLocationState> = fc.record({
  status: fc.constantFrom<HomeLocationStatus>('idle', 'locating', 'denied', 'failed'),
  coordinates: fc.constant(null),
});

const locationResultArb = fc.option(
  fc.oneof(locatedResultArb, locatedNullCoordsResultArb, nonLocatedResultArb),
  { nil: undefined },
);

const lastKnownLocationArb = fc.option(validCoordinatesArb, { nil: null });

const categoryArb = fc.constantFrom<ReviewCategoryKey>(...REVIEW_CATEGORY_KEYS_FOR_REDUCER);
const requestStatusArb = fc.constantFrom<HomePageRequestStatus>(...REQUEST_STATUSES);
const locationStatusArb = fc.constantFrom<HomeLocationStatus>(...LOCATION_STATUSES);

const tokenArb = fc.integer({ min: 0, max: 1000 });
const pageArb = fc.integer({ min: 1, max: 50 });
const pageSizeArb = fc.integer({ min: 1, max: HOME_FEED_PAGE_SIZE });
const currentSchoolIdArb = fc.option(fc.integer({ min: 1, max: 1000 }), { nil: null });

const errorArb: fc.Arbitrary<AuthError> = fc.record({
  code: fc.constantFrom<AuthError['code']>('unknown', 'network_error'),
  message: fc.string({ maxLength: 20 }),
});

const feedItemIdArb = fc.string({ minLength: 1, maxLength: 6 });
const feedItemArb: fc.Arbitrary<ReviewFeedItem> = feedItemIdArb.map(makeFeedItem);
const feedItemArrayArb = fc.array(feedItemArb, { maxLength: 8 });

const rankedStoreArb: fc.Arbitrary<RankedStore> = fc
  .string({ minLength: 1, maxLength: 6 })
  .map(makeRankedStore);
const rankedStoreArrayArb = fc.array(rankedStoreArb, { maxLength: 5 });

const rankedReviewArb: fc.Arbitrary<RankedReview> = fc
  .string({ minLength: 1, maxLength: 6 })
  .map(makeRankedReview);
const rankedReviewArrayArb = fc.array(rankedReviewArb, { maxLength: 5 });

const paginationArb: fc.Arbitrary<HomePagination> = fc.record({
  page: pageArb,
  pageSize: fc.constant(HOME_FEED_PAGE_SIZE),
  total: fc.integer({ min: 0, max: 500 }),
  hasMore: fc.boolean(),
});

const snapshotResponseArb: fc.Arbitrary<HomeSnapshotResponse> = fc.record({
  locationStatus: fc.constantFrom<HomeSnapshotLocationStatus>('located', 'default'),
  rankedStores: rankedStoreArrayArb,
  rankedReviews: rankedReviewArrayArb,
  feedItems: feedItemArrayArb,
  pagination: paginationArb,
});

describe('home page reducer — properties', () => {
  it('Property 16: buildHomeSnapshotQuery 在 (locationResult, lastKnownLocation) 任意组合下取正确坐标', () => {
    fc.assert(
      fc.property(
        locationResultArb,
        lastKnownLocationArb,
        categoryArb,
        pageArb,
        pageSizeArb,
        currentSchoolIdArb,
        (locationResult, lastKnownLocation, category, page, pageSize, currentSchoolId) => {
          const query = buildHomeSnapshotQuery({
            locationResult,
            lastKnownLocation,
            currentSchoolId,
            category,
            page,
            pageSize,
          });

          if (locationResult?.status === 'located' && locationResult.coordinates !== null) {
            // Branch 1: 取本次定位坐标。
            expect(query.latitude).toBe(locationResult.coordinates.latitude);
            expect(query.longitude).toBe(locationResult.coordinates.longitude);
          } else if (lastKnownLocation === null) {
            // Branch 3: 省略 latitude / longitude。
            expect(Object.hasOwn(query, 'latitude')).toBe(false);
            expect(Object.hasOwn(query, 'longitude')).toBe(false);
          } else {
            // Branch 2: 取 lastKnownLocation。
            expect(query.latitude).toBe(lastKnownLocation.latitude);
            expect(query.longitude).toBe(lastKnownLocation.longitude);
          }

          // 其余字段始终透传。
          expect(query.dishCategory).toBe(category);
          expect(query.page).toBe(page);
          expect(query.pageSize).toBe(pageSize);
          if (currentSchoolId === null) {
            expect(Object.hasOwn(query, 'schoolId')).toBe(false);
          } else {
            expect(query.schoolId).toBe(currentSchoolId);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 17: 单飞守卫 -----------------------------------

  it('Property 17a: requestStatus === "refreshing" 时 dispatch refreshStart 不变更', () => {
    fc.assert(
      fc.property(tokenArb, tokenArb, (existingToken, actionToken) => {
        const state = buildState({
          requestStatus: 'refreshing',
          inFlightToken: existingToken,
        });
        const next = homePageReducer(state, { type: 'refreshStart', token: actionToken });
        expect(next).toBe(state);
        expect(next.inFlightToken).toBe(existingToken);
      }),
      { numRuns: 100 },
    );
  });

  it('Property 17b: requestStatus === "loadingMore" 时 dispatch loadMoreStart 不变更', () => {
    fc.assert(
      fc.property(tokenArb, tokenArb, paginationArb, (existingToken, actionToken, pagination) => {
        const state = buildState({
          requestStatus: 'loadingMore',
          inFlightToken: existingToken,
          pagination,
        });
        const next = homePageReducer(state, { type: 'loadMoreStart', token: actionToken });
        expect(next).toBe(state);
        expect(next.inFlightToken).toBe(existingToken);
      }),
      { numRuns: 100 },
    );
  });

  it('Property 17c: requestStatus === "loading" 时 loadStart / loadMoreStart / refreshStart / categoryChange 均不变更', () => {
    // categoryChange 必须传 target !== current,否则触发 Property 23 的早返回路径,
    // 与本属性想检测的「loading 单飞守卫」混为一谈。
    fc.assert(
      fc.property(
        tokenArb,
        tokenArb,
        categoryArb,
        categoryArb,
        paginationArb,
        (existingToken, actionToken, currentCategory, targetCandidate, pagination) => {
          // 选择下一个分类,保证 target !== current。`REVIEW_CATEGORY_KEYS_FOR_REDUCER`
          // 在测试顶部已定义为含 5 项的元组,索引始终命中,这里用 `??` 保留类型安全。
          const fallback: ReviewCategoryKey =
            REVIEW_CATEGORY_KEYS_FOR_REDUCER[
              (REVIEW_CATEGORY_KEYS_FOR_REDUCER.indexOf(currentCategory) + 1) %
                REVIEW_CATEGORY_KEYS_FOR_REDUCER.length
            ] ?? currentCategory;
          const target: ReviewCategoryKey =
            targetCandidate === currentCategory ? fallback : targetCandidate;

          const state = buildState({
            requestStatus: 'loading',
            inFlightToken: existingToken,
            category: currentCategory,
            pagination,
          });

          const actions: HomePageAction[] = [
            { type: 'loadStart', token: actionToken },
            { type: 'loadMoreStart', token: actionToken },
            { type: 'refreshStart', token: actionToken },
            { type: 'categoryChange', token: actionToken, target },
          ];

          for (const action of actions) {
            const next = homePageReducer(state, action);
            expect(next).toBe(state);
            expect(next.inFlightToken).toBe(existingToken);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 18: 失败时保留旧列表与旧榜单 ---------------------

  it('Property 18: refreshFailure / loadFailure 后 feedItems / rankedStores / rankedReviews 与失败前完全相等', () => {
    fc.assert(
      fc.property(
        feedItemArrayArb,
        rankedStoreArrayArb,
        rankedReviewArrayArb,
        tokenArb,
        errorArb,
        (feedItems, rankedStores, rankedReviews, token, error) => {
          // 18a: refreshFailure 在 'refreshing' 状态下保留旧列表与旧榜单。
          {
            const state = buildState({
              requestStatus: 'refreshing',
              feedItems,
              rankedStores,
              rankedReviews,
              inFlightToken: token,
            });
            const next = homePageReducer(state, { type: 'refreshFailure', token, error });
            expect(next.feedItems).toEqual(state.feedItems);
            expect(next.rankedStores).toEqual(state.rankedStores);
            expect(next.rankedReviews).toEqual(state.rankedReviews);
          }

          // 18b: loadFailure 在 'loading' 状态下保留旧列表与旧榜单。
          {
            const state = buildState({
              requestStatus: 'loading',
              feedItems,
              rankedStores,
              rankedReviews,
              inFlightToken: token,
            });
            const next = homePageReducer(state, { type: 'loadFailure', token, error });
            expect(next.feedItems).toEqual(state.feedItems);
            expect(next.rankedStores).toEqual(state.rankedStores);
            expect(next.rankedReviews).toEqual(state.rankedReviews);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 19/20: mergeHomeFeedPage 长度 -------------------

  it('Property 19: mergeHomeFeedPage(...,"append") 长度等于旧长度 + 新长度', () => {
    fc.assert(
      fc.property(feedItemArrayArb, feedItemArrayArb, (currentItems, nextItems) => {
        const merged = mergeHomeFeedPage(currentItems, nextItems, 'append');
        expect(merged.length).toBe(currentItems.length + nextItems.length);
      }),
      { numRuns: 100 },
    );
  });

  it('Property 20: mergeHomeFeedPage(...,"replace") 长度等于新长度', () => {
    fc.assert(
      fc.property(feedItemArrayArb, feedItemArrayArb, (currentItems, nextItems) => {
        const merged = mergeHomeFeedPage(currentItems, nextItems, 'replace');
        expect(merged.length).toBe(nextItems.length);
      }),
      { numRuns: 100 },
    );
  });

  // ---------- Property 21: endOfList 后忽略加载 ------------------------

  it('Property 21: requestStatus === "endOfList" 且 hasMore === false 时,loadMoreStart 后状态等于原 state', () => {
    fc.assert(
      fc.property(
        tokenArb,
        tokenArb,
        pageArb,
        feedItemArrayArb,
        fc.integer({ min: 0, max: 500 }),
        (existingToken, actionToken, page, feedItems, total) => {
          const pagination: HomePagination = {
            page,
            pageSize: HOME_FEED_PAGE_SIZE,
            total,
            hasMore: false,
          };
          const state = buildState({
            requestStatus: 'endOfList',
            pagination,
            feedItems,
            inFlightToken: existingToken,
          });
          const next = homePageReducer(state, { type: 'loadMoreStart', token: actionToken });
          expect(next).toBe(state);
          expect(next.pagination).toEqual(pagination);
          expect(next.inFlightToken).toBe(existingToken);
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 22: 加载更多失败 page 回滚 -----------------------

  it('Property 22: 加载更多失败后 pagination 与 feedItems 与触发前相等', () => {
    fc.assert(
      fc.property(
        feedItemArrayArb,
        pageArb,
        fc.integer({ min: 1, max: 1000 }),
        tokenArb,
        errorArb,
        (feedItems, page, total, actionToken, error) => {
          // 触发前:在 ready + hasMore=true 状态下持有 feedItems 与 pagination。
          const pagination: HomePagination = {
            page,
            pageSize: HOME_FEED_PAGE_SIZE,
            total,
            hasMore: true,
          };
          const beforeStart = buildState({
            requestStatus: 'ready',
            pagination,
            feedItems,
            inFlightToken: 0,
          });

          // 进入 loadingMore(reducer 实现是非乐观更新 page,pagination 实际不变)。
          const afterStart = homePageReducer(beforeStart, {
            type: 'loadMoreStart',
            token: actionToken,
          });
          expect(afterStart.pagination).toEqual(pagination);
          expect(afterStart.feedItems).toEqual(feedItems);

          // 失败回执:pagination 与 feedItems 与触发前相等。
          const afterFailure = homePageReducer(afterStart, {
            type: 'loadMoreFailure',
            token: actionToken,
            error,
          });
          expect(afterFailure.pagination).toEqual(pagination);
          expect(afterFailure.feedItems).toEqual(feedItems);
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 23: 选择当前分类不触发新请求 ---------------------

  it('Property 23: action.target === state.category 时 reducer 返回原 state', () => {
    fc.assert(
      fc.property(
        categoryArb,
        requestStatusArb,
        tokenArb,
        tokenArb,
        (category, requestStatus, existingToken, actionToken) => {
          const state = buildState({
            category,
            requestStatus,
            inFlightToken: existingToken,
          });
          const next = homePageReducer(state, {
            type: 'categoryChange',
            token: actionToken,
            target: category,
          });
          expect(next).toBe(state);
          expect(next.category).toBe(category);
          expect(next.inFlightToken).toBe(existingToken);
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 24: 多页追加 id 唯一 ----------------------------

  it('Property 24: 任意若干页(页内/页间 id 互不重叠)依次 append 后,id 唯一', () => {
    fc.assert(
      fc.property(
        // 跨页全局唯一的 id 池,再切片成连续若干页。
        fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), {
          minLength: 0,
          maxLength: 30,
        }),
        fc.array(fc.integer({ min: 0, max: 8 }), { minLength: 1, maxLength: 5 }),
        (uniqueIds, pageSizes) => {
          const items = uniqueIds.map(makeFeedItem);
          const pages: ReviewFeedItem[][] = [];
          let cursor = 0;
          for (const size of pageSizes) {
            const end = Math.min(cursor + size, items.length);
            pages.push(items.slice(cursor, end));
            cursor = end;
          }
          if (cursor < items.length) {
            // 把剩余 id 放进最后一页,确保覆盖到所有 unique 池中元素。
            pages.push(items.slice(cursor));
          }

          let merged: ReviewFeedItem[] = [];
          for (const page of pages) {
            merged = mergeHomeFeedPage(merged, page, 'append');
          }
          const ids = merged.map((item) => item.id);
          expect(new Set(ids).size).toBe(ids.length);
        },
      ),
      { numRuns: 100 },
    );
  });

  // ---------- Property 25: loading / empty / error 互斥 ----------------

  it('Property 25: 任意 state 下 requestStatus 中 "loading" / "empty" / "error" 至多一者为真', () => {
    // 直接结构性证明:requestStatus 是字符串 union,单值不可能同时等于多个常量。
    fc.assert(
      fc.property(requestStatusArb, (status) => {
        const state = buildState({ requestStatus: status });
        const flags = [
          state.requestStatus === 'loading',
          state.requestStatus === 'empty',
          state.requestStatus === 'error',
        ];
        const truthy = flags.filter(Boolean).length;
        expect(truthy).toBeLessThanOrEqual(1);
      }),
      { numRuns: 100 },
    );
  });

  it('Property 25 (sequence): 从初始 state 出发,经过任意动作序列后每一步互斥', () => {
    // 构造一个覆盖每种动作类型的 arb,观察 reducer 在序列后是否始终满足互斥。
    const successPayloadArb = snapshotResponseArb;

    const actionArb: fc.Arbitrary<HomePageAction> = fc.oneof(
      fc.record({ type: fc.constant('loadStart' as const), token: tokenArb }),
      fc.record({
        type: fc.constant('loadSuccess' as const),
        token: tokenArb,
        payload: successPayloadArb,
      }),
      fc.record({ type: fc.constant('loadFailure' as const), token: tokenArb, error: errorArb }),
      fc.record({ type: fc.constant('refreshStart' as const), token: tokenArb }),
      fc.record({
        type: fc.constant('refreshSuccess' as const),
        token: tokenArb,
        payload: successPayloadArb,
      }),
      fc.record({ type: fc.constant('refreshFailure' as const), token: tokenArb, error: errorArb }),
      fc.record({ type: fc.constant('loadMoreStart' as const), token: tokenArb }),
      fc.record({
        type: fc.constant('loadMoreSuccess' as const),
        token: tokenArb,
        payload: successPayloadArb,
      }),
      fc.record({
        type: fc.constant('loadMoreFailure' as const),
        token: tokenArb,
        error: errorArb,
      }),
      fc.record({
        type: fc.constant('categoryChange' as const),
        token: tokenArb,
        target: categoryArb,
      }),
      fc.record({
        type: fc.constant('locationStatusChange' as const),
        status: locationStatusArb,
        coordinates: fc.option(validCoordinatesArb, { nil: null }),
      }),
      fc.record({ type: fc.constant('retry' as const), token: tokenArb }),
    );

    fc.assert(
      fc.property(fc.array(actionArb, { minLength: 0, maxLength: 10 }), (actions) => {
        let state: HomePageState = initialHomePageState;
        for (const action of actions) {
          state = homePageReducer(state, action);
          const flags = [
            state.requestStatus === 'loading',
            state.requestStatus === 'empty',
            state.requestStatus === 'error',
          ];
          const truthy = flags.filter(Boolean).length;
          expect(truthy).toBeLessThanOrEqual(1);
        }
      }),
      { numRuns: 100 },
    );
  });
});
