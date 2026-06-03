import { Env } from './Env';

const AMAP_SCRIPT_ID = 'shiyou-amap-jsapi';
const AMAP_VERSION = '2.0';
const AMAP_PLUGINS = ['AMap.Geocoder', 'AMap.PlaceSearch'];

type AmapConfigInput = {
  key: string | undefined;
  securityJsCode: string | undefined;
};

export type AmapConfig =
  | { ok: true; key: string; securityJsCode?: string }
  | { ok: false; reason: 'missing_key' };

export type AmapLngLat = [number, number];

type AmapLngLatObject = {
  getLng: () => number;
  getLat: () => number;
};

export type AmapMapClickEvent = {
  lnglat: AmapLngLatObject;
};

export type AmapMapInstance = {
  destroy: () => void;
  getCenter: () => AmapLngLatObject;
  on: (event: 'click' | 'moveend', handler: (event: AmapMapClickEvent) => void) => void;
  setCenter: (position: AmapLngLat) => void;
};

export type AmapMarkerInstance = {
  setPosition: (position: AmapLngLat) => void;
};

export type AmapPoi = {
  id?: string;
  name?: string;
  address?: string;
  location?: AmapLngLatObject;
};

export type AmapGeocoderInstance = {
  getAddress: (
    lnglat: AmapLngLat,
    callback: (
      status: string,
      result: { regeocode?: { formattedAddress?: string; pois?: AmapPoi[] } },
    ) => void,
  ) => void;
};

export type AmapPlaceSearchInstance = {
  search: (
    keyword: string,
    callback: (status: string, result: { poiList?: { pois?: AmapPoi[] } } | string) => void,
  ) => void;
};

export type AmapNamespace = {
  Map: new (
    container: HTMLElement,
    options: { center: AmapLngLat; resizeEnable: boolean; zoom: number },
  ) => AmapMapInstance;
  Marker: new (options: { map: AmapMapInstance; position: AmapLngLat }) => AmapMarkerInstance;
  Geocoder: new (options?: { city?: string; radius?: number }) => AmapGeocoderInstance;
  PlaceSearch: new (options?: { city?: string; pageSize?: number }) => AmapPlaceSearchInstance;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- Window augmentation requires declaration merging.
  interface Window {
    AMap?: AmapNamespace;
    _AMapSecurityConfig?: { securityJsCode: string };
    __shiyouAmapPromise?: Promise<AmapNamespace>;
  }
}

export function resolveAmapConfig(input: AmapConfigInput): AmapConfig {
  const key = input.key?.trim();
  if (!key) {
    return { ok: false, reason: 'missing_key' };
  }
  const securityJsCode = input.securityJsCode?.trim();
  return securityJsCode ? { key, ok: true, securityJsCode } : { key, ok: true };
}

export function getAmapConfig(): AmapConfig {
  return resolveAmapConfig({
    key: Env.NEXT_PUBLIC_AMAP_JS_API_KEY,
    securityJsCode: Env.NEXT_PUBLIC_AMAP_SECURITY_JS_CODE,
  });
}

export async function loadAmap(): Promise<AmapNamespace> {
  const config = getAmapConfig();
  if (!config.ok) {
    throw new Error(config.reason);
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new TypeError('browser_required');
  }
  if (window.AMap) {
    return window.AMap;
  }
  if (window.__shiyouAmapPromise) {
    const existingPromise = await window.__shiyouAmapPromise;
    return existingPromise;
  }
  if (config.securityJsCode) {
    window._AMapSecurityConfig = { securityJsCode: config.securityJsCode };
  }

  // eslint-disable-next-line promise/avoid-new -- AMap JSAPI exposes script load callbacks, so this bridges them into one shared promise.
  window.__shiyouAmapPromise = new Promise<AmapNamespace>((resolve, reject) => {
    const existing = document.querySelector(`#${AMAP_SCRIPT_ID}`);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.AMap) {
          resolve(window.AMap);
        } else {
          reject(new Error('amap_unavailable'));
        }
      });
      existing.addEventListener('error', () => {
        reject(new Error('amap_load_failed'));
      });
      return;
    }

    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: config.key,
      plugin: AMAP_PLUGINS.join(','),
      v: AMAP_VERSION,
    });
    script.id = AMAP_SCRIPT_ID;
    script.async = true;
    script.src = `https://webapi.amap.com/maps?${params.toString()}`;
    script.addEventListener('load', () => {
      if (window.AMap) {
        resolve(window.AMap);
      } else {
        reject(new Error('amap_unavailable'));
      }
    });
    script.addEventListener('error', () => {
      reject(new Error('amap_load_failed'));
    });
    document.head.append(script);
  });

  const amap = await window.__shiyouAmapPromise;
  return amap;
}
