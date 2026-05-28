import type { HomeSnapshotQuery } from '@/types/home';
import { getWxJsSdkSignature } from './wx-jssdk-signature';

// `mergeHomeFeedPage` 的权威定义位于 `homePageReducer.ts`,这里仅 re-export 以维持既有调用方的向后兼容。
// 新代码请直接从 `./homePageReducer` 引入。
export { mergeHomeFeedPage } from './homePageReducer';

/**
 * 用户自身定位状态。
 *
 * - `'idle'`: 尚未发起定位请求。
 * - `'locating'`: 定位请求进行中。
 * - `'located'`: 已成功获得合法坐标。
 * - `'denied'`: 用户拒绝授权(浏览器 `PositionError.code === 1` 或微信权限拒绝)。
 * - `'failed'`: 其它失败,含超时、不支持、签名失败、坐标越界、未知错误。
 */
export type HomeLocationStatus = 'idle' | 'locating' | 'located' | 'denied' | 'failed';

export type HomeCoordinates = {
  latitude: number;
  longitude: number;
};

export type HomeLocationState = {
  status: HomeLocationStatus;
  coordinates: HomeCoordinates | null;
};

const LOCATION_TIMEOUT_MS = 10_000;

const FAILED_STATE: HomeLocationState = { status: 'failed', coordinates: null };
const DENIED_STATE: HomeLocationState = { status: 'denied', coordinates: null };

/**
 * 微信 JS-SDK 中 `wx.getLocation` 的最小调用契约。仅声明本 helper 实际依赖的字段,
 * 避免引入完整的微信 SDK 类型依赖。
 */
type WxGetLocationSuccess = {
  latitude: number;
  longitude: number;
  errMsg?: string;
};

type WxGetLocationFailure = {
  errMsg?: string;
};

type WxGetLocationOptions = {
  type?: 'wgs84' | 'gcj02';
  success?: (res: WxGetLocationSuccess) => void;
  fail?: (err: WxGetLocationFailure) => void;
  complete?: () => void;
};

type WxGlobal = {
  getLocation?: (options: WxGetLocationOptions) => void;
};

type WxCapableWindow = Window & { wx?: WxGlobal };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidCoordinates(latitude: unknown, longitude: unknown): boolean {
  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) {
    return false;
  }
  if (latitude < -90 || latitude > 90) {
    return false;
  }
  if (longitude < -180 || longitude > 180) {
    return false;
  }
  return true;
}

function isWxAuthDeniedErrMsg(errMsg: string | undefined): boolean {
  if (!errMsg) {
    return false;
  }
  const normalized = errMsg.toLowerCase();
  return normalized.includes('auth deny') || normalized.includes('cancel');
}

/**
 * 通过 `navigator.geolocation` 请求一次浏览器定位。
 * @returns 解析为统一形状 `HomeLocationState`,内部把回调 API 适配为 Promise。
 */
async function requestBrowserLocation(): Promise<HomeLocationState> {
  // 满足 typescript-eslint/require-await 与 promise-function-async 同时启用时的约束:
  // 异步函数体内必须有真实的 await,但末尾的 `return new Promise(...)` 又不能写成
  // `return await` (return-await 规则)。这里把 await 放在函数入口做无副作用的 yield。
  await Promise.resolve();
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return FAILED_STATE;
  }

  // navigator.geolocation 仅提供回调形式 API,这里是 callback → Promise 的窄桥。
  // eslint-disable-next-line promise/avoid-new
  return new Promise<HomeLocationState>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!isValidCoordinates(latitude, longitude)) {
          resolve(FAILED_STATE);
          return;
        }
        resolve({
          status: 'located',
          coordinates: { latitude, longitude },
        });
      },
      (error) => {
        resolve(error.code === 1 ? DENIED_STATE : FAILED_STATE);
      },
      {
        timeout: LOCATION_TIMEOUT_MS,
        maximumAge: 0,
        enableHighAccuracy: false,
      },
    );
  });
}

/**
 * 通过 `wx.getLocation` 请求一次微信小程序 / H5 定位。
 * @param wx 仅当 `window.wx.getLocation` 存在时调用,内部已做存在性校验。
 * @returns 解析为统一形状 `HomeLocationState`,带有 10s 超时与坐标范围校验。
 */
async function requestWxLocation(wx: WxGlobal): Promise<HomeLocationState> {
  // 与 `requestBrowserLocation` 同理,异步函数体内补一个无副作用的 await。
  await Promise.resolve();
  const { getLocation } = wx;
  if (typeof getLocation !== 'function') {
    return FAILED_STATE;
  }

  // wx.getLocation 仅提供回调形式 API,这里是 callback → Promise 的窄桥。
  // eslint-disable-next-line promise/avoid-new
  return new Promise<HomeLocationState>((resolve) => {
    let settled = false;
    const settle = (state: HomeLocationState) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(state);
    };

    const timeoutId = setTimeout(() => {
      settle(FAILED_STATE);
    }, LOCATION_TIMEOUT_MS);

    try {
      getLocation({
        type: 'wgs84',
        success: (res) => {
          clearTimeout(timeoutId);
          if (!isValidCoordinates(res.latitude, res.longitude)) {
            settle(FAILED_STATE);
            return;
          }
          settle({
            status: 'located',
            coordinates: {
              latitude: res.latitude,
              longitude: res.longitude,
            },
          });
        },
        fail: (err) => {
          clearTimeout(timeoutId);
          settle(isWxAuthDeniedErrMsg(err.errMsg) ? DENIED_STATE : FAILED_STATE);
        },
      });
    } catch {
      clearTimeout(timeoutId);
      settle(FAILED_STATE);
    }
  });
}

/**
 * 获取用户自身坐标的统一入口。
 *
 * 探测顺序:
 *   1. `window` 不存在 → `'failed'`。
 *   2. `window.wx?.getLocation` 可用且 `getWxJsSdkSignature()` 解析为非 `null` → 微信路径。
 *   3. 否则 `navigator.geolocation` 可用 → 浏览器路径。
 *   4. 都不可用 → `'failed'`。
 *
 * 微信签名失败(`getWxJsSdkSignature()` 返回 `null`)时**不**回退到浏览器,
 * 这与 design.md 中「避免在公众号内出现两次定位弹窗」的决策一致。
 * @returns 统一形状 `{ status, coordinates }`;失败时 `coordinates` 为 `null`。
 */
export async function requestLocation(): Promise<HomeLocationState> {
  if (typeof window === 'undefined') {
    return FAILED_STATE;
  }

  const { wx } = window as WxCapableWindow;
  if (wx && typeof wx.getLocation === 'function') {
    const signature = await getWxJsSdkSignature();
    if (signature !== null) {
      return requestWxLocation(wx);
    }
    // 微信环境但签名不可用:按设计直接 failed,不回退浏览器。
    return FAILED_STATE;
  }

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    return requestBrowserLocation();
  }

  return FAILED_STATE;
}

/**
 * 浏览器 `GeolocationPositionError` 的最小结构契约。仅保留 `code` 字段,
 * 与 `PositionError.code` 的取值集合(1=PERMISSION_DENIED, 其它=非鉴权失败)对齐。
 */
type HomeLocationErrorLike = {
  code: number;
};

/**
 * 把 `GeolocationPositionError`(或微信回调 errMsg)映射为统一的 `HomeLocationStatus`。
 * @param error 浏览器 / 微信回调里的错误对象,只读取 `code` 字段。
 * @returns `'denied'`(`code === 1`)或 `'failed'`(其它)。
 */
export function getHomeLocationFailureStatus(error: HomeLocationErrorLike): HomeLocationStatus {
  return error.code === 1 ? 'denied' : 'failed';
}

/**
 * 从 `HomeLocationState` 中抽取请求体的 `latitude` / `longitude` 字段。
 *
 * 仅当 `status === 'located'` 且坐标存在时透传;其它状态返回空对象,由 adapter
 * 进一步在请求体中省略对应字段。
 * @param location 定位 helper 返回的统一状态。
 * @returns 包含 `latitude` / `longitude` 的偏对象,可直接 spread 到 `HomeSnapshotQuery`。
 */
export function buildHomeLocationQuery(
  location: HomeLocationState,
): Pick<HomeSnapshotQuery, 'latitude' | 'longitude'> {
  if (location.status !== 'located' || !location.coordinates) {
    return {};
  }
  return {
    latitude: location.coordinates.latitude,
    longitude: location.coordinates.longitude,
  };
}
