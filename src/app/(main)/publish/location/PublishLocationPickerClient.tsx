'use client';

import { AlertCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getAmapConfig, loadAmap } from '@/libs/amap';
import type {
  AmapGeocoderInstance,
  AmapLngLat,
  AmapMapInstance,
  AmapMarkerInstance,
  AmapPlaceSearchInstance,
  AmapPoi,
} from '@/libs/amap';
import { PublishStepHeader } from '../_components/PublishStepHeader';
import {
  applyPublishLocationSelection,
  isWechatUserAgent,
  readPublishPendingStoreDraft,
  savePublishPendingStoreDraft,
} from '../publish-location-state';
import type { PublishLocationSelection, PublishPendingStoreDraft } from '../publish-location-state';

const copy = appCopy.publishReviewPage.locationPicker;
const DEFAULT_CENTER: AmapLngLat = [113.912_45, 35.332_31];

type MapStatus = 'loading' | 'ready' | 'missing_key' | 'load_failed';
type SearchStatus = 'idle' | 'searching' | 'empty' | 'failed';

type LocationCandidate = {
  id: string;
  name: string;
  address: string;
  position: AmapLngLat;
};

function getPoiPosition(poi: AmapPoi): AmapLngLat | null {
  const lng = poi.location?.getLng();
  const lat = poi.location?.getLat();
  if (typeof lng !== 'number' || typeof lat !== 'number') {
    return null;
  }
  return [lng, lat];
}

function buildSelection(
  position: AmapLngLat,
  name: string,
  address: string,
): PublishLocationSelection {
  return {
    address,
    latitude: position[1],
    longitude: position[0],
    name,
  };
}

function noopCleanup(): void {
  /* no-op cleanup used when the map cannot initialize */
}

function mapPoiToCandidate(poi: AmapPoi, index: number, keyword: string): LocationCandidate | null {
  const position = getPoiPosition(poi);
  if (!position) {
    return null;
  }
  return {
    address: poi.address ?? copy.candidateAddressFallback,
    id: poi.id ?? `${poi.name ?? keyword}-${index}`,
    name: poi.name ?? keyword,
    position,
  };
}

function LocationMapPanel({
  locating,
  mapContainerRef,
  mapStatus,
  onLocate,
}: {
  locating: boolean;
  mapContainerRef: RefObject<HTMLDivElement | null>;
  mapStatus: MapStatus;
  onLocate: () => void;
}) {
  const mapUnavailable = mapStatus === 'missing_key' || mapStatus === 'load_failed';
  const unavailableDescription =
    mapStatus === 'missing_key' ? copy.missingKeyDescription : copy.loadFailedDescription;

  return (
    <section className="mt-4 px-4">
      <div
        aria-label={copy.mapContainerLabel}
        className="relative h-[290px] overflow-hidden rounded-3xl bg-sy-brand-bg shadow-sy-sm ring-1 ring-sy-border/50 transition-shadow duration-300 hover:shadow-sy-md"
        ref={mapContainerRef}
        role="application"
      >
        {mapStatus === 'loading' ? (
          <div className="flex h-full animate-pulse items-center justify-center text-[12px] font-medium text-sy-text-secondary">
            {copy.locatingLabel}
          </div>
        ) : null}
        {mapUnavailable ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-white/95 px-8 text-center">
            <AlertCircle aria-hidden="true" className="size-7 animate-bounce text-sy-warning" />
            <h2 className="text-[14px] font-bold text-sy-text">{copy.fallbackTitle}</h2>
            <p className="max-w-xs text-[11px] leading-relaxed text-sy-text-secondary">
              {unavailableDescription}
            </p>
          </div>
        ) : null}
        {mapStatus === 'ready' ? (
          <button
            className="absolute right-4 bottom-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[11px] font-semibold text-sy-text shadow-sy-md ring-1 ring-sy-primary/10 transition-all hover:shadow-lg active:scale-95"
            onClick={onLocate}
            type="button"
          >
            <LocateFixed
              aria-hidden="true"
              className={`size-3.5 text-sy-primary ${locating ? 'animate-spin' : 'animate-pulse'}`}
            />
            <span>{locating ? copy.locatingLabel : copy.currentLocationAction}</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}

function SelectedLocationCard({
  locationHint,
  selection,
}: {
  locationHint: string | null;
  selection: PublishLocationSelection | null;
}) {
  return (
    <section className="mt-4 px-4">
      <div className="rounded-2xl bg-gradient-to-br from-sy-primary/[0.02] to-sy-primary/[0.08] p-4 shadow-sy-sm ring-1 ring-sy-primary/10 transition-all duration-300 hover:shadow-sy-md active:scale-[0.99]">
        <div className="flex items-start gap-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/60 bg-sy-primary-light text-sy-primary shadow-sy-sm">
            <MapPin aria-hidden="true" className="size-4 animate-bounce" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold tracking-wider text-sy-primary uppercase">
              {copy.selectedLabel}
            </p>
            <h2 className="mt-0.5 truncate text-[15px] font-bold text-sy-text">
              {selection?.name ?? copy.selectedPlaceholder}
            </h2>
            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-sy-text-secondary">
              {selection?.address ?? copy.manualHint}
            </p>
          </div>
        </div>
        {locationHint ? (
          <div className="mt-3.5 rounded-xl border border-sy-warning/10 bg-sy-warning/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-sy-warning">
            {locationHint}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function LocationCandidateSection({
  candidates,
  onCandidateClick,
  searchStatus,
}: {
  candidates: LocationCandidate[];
  onCandidateClick: (candidate: LocationCandidate) => void;
  searchStatus: SearchStatus;
}) {
  if (candidates.length === 0 && searchStatus !== 'empty' && searchStatus !== 'failed') {
    return null;
  }

  return (
    <section
      aria-label={copy.candidateListLabel}
      className="animate-fadeIn mt-4 px-4 transition-all duration-300"
    >
      {candidates.length > 0 ? (
        <ul className="divide-y divide-sy-border/30 overflow-hidden rounded-2xl bg-sy-bg-card shadow-sy-sm ring-1 ring-sy-border/50">
          {candidates.map((candidate) => (
            <li key={candidate.id}>
              <button
                className="flex w-full items-start gap-3.5 px-4.5 py-3.5 text-left transition-all duration-150 active:scale-[0.99] active:bg-sy-primary/[0.04]"
                onClick={() => {
                  onCandidateClick(candidate);
                }}
                type="button"
              >
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sy-primary/80" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] leading-snug font-bold text-sy-text">
                    {candidate.name}
                  </span>
                  <span className="mt-1 line-clamp-1 block text-[11px] leading-normal text-sy-text-secondary">
                    {candidate.address}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-sy-bg-card p-5 text-center shadow-sy-sm ring-1 ring-sy-border/50">
          <h2 className="text-[13px] font-bold text-sy-text">{copy.searchEmptyTitle}</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-sy-text-secondary">
            {searchStatus === 'failed' ? copy.loadFailedDescription : copy.searchEmptyDescription}
          </p>
        </div>
      )}
    </section>
  );
}

function LocationConfirmBar({
  canConfirm,
  onConfirm,
}: {
  canConfirm: boolean;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-sy-border/40 bg-white/80 px-4 pt-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] backdrop-blur-md">
      <button
        className={
          canConfirm
            ? 'h-12 w-full rounded-full bg-gradient-to-r from-sy-primary to-rose-400 text-[14px] font-semibold text-sy-primary-foreground shadow-sy-sm transition-all duration-200 active:scale-[0.98]'
            : 'h-12 w-full cursor-not-allowed rounded-full bg-sy-primary/20 text-[14px] font-semibold text-sy-primary-foreground/60 transition-all duration-200'
        }
        disabled={!canConfirm}
        onClick={onConfirm}
        type="button"
      >
        {copy.confirmAction}
      </button>
    </div>
  );
}

export function PublishLocationPickerClient() {
  const router = useRouter();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<AmapMapInstance | null>(null);
  const markerRef = useRef<AmapMarkerInstance | null>(null);
  const geocoderRef = useRef<AmapGeocoderInstance | null>(null);
  const placeSearchRef = useRef<AmapPlaceSearchInstance | null>(null);

  const [draft, setDraft] = useState<PublishPendingStoreDraft | null>(null);
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading');
  const [searchStatus, setSearchStatus] = useState<SearchStatus>('idle');
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<PublishLocationSelection | null>(null);
  const [candidates, setCandidates] = useState<LocationCandidate[]>([]);
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState<string | null>(null);

  const goBack = () => {
    router.replace('/publish?step=pendingStore');
  };

  const selectPosition = (position: AmapLngLat, fallbackName = copy.defaultPoiName) => {
    markerRef.current?.setPosition(position);
    mapRef.current?.setCenter(position);
    const fallbackSelection = buildSelection(position, fallbackName, copy.defaultAddress);
    const geocoder = geocoderRef.current;
    if (!geocoder) {
      setSelection(fallbackSelection);
      return;
    }
    geocoder.getAddress(position, (status, result) => {
      const address = result.regeocode?.formattedAddress ?? copy.defaultAddress;
      const poiName = result.regeocode?.pois?.[0]?.name ?? fallbackName;
      setSelection(buildSelection(position, poiName, address));
      if (status !== 'complete') {
        setLocationHint(copy.locateFailedDescription);
      }
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      setMapStatus('load_failed');
      return noopCleanup;
    }
    setDraft(readPublishPendingStoreDraft(window.sessionStorage));
    const config = getAmapConfig();
    if (!config.ok) {
      setMapStatus('missing_key');
      return noopCleanup;
    }

    let active = true;
    async function initializeMap() {
      try {
        const AMap = await loadAmap();
        if (!active) {
          return;
        }
        const container = mapContainerRef.current;
        if (!container) {
          return;
        }
        const map = new AMap.Map(container, {
          center: DEFAULT_CENTER,
          resizeEnable: true,
          zoom: 16,
        });
        const marker = new AMap.Marker({ map, position: DEFAULT_CENTER });
        mapRef.current = map;
        markerRef.current = marker;
        geocoderRef.current = new AMap.Geocoder({ city: '新乡', radius: 500 });
        placeSearchRef.current = new AMap.PlaceSearch({ city: '新乡', pageSize: 8 });
        map.on('click', (event) => {
          selectPosition([event.lnglat.getLng(), event.lnglat.getLat()]);
        });
        selectPosition(DEFAULT_CENTER, copy.addressFallback);
        setMapStatus('ready');
      } catch {
        if (active) {
          setMapStatus('load_failed');
        }
      }
    }

    void initializeMap();

    return () => {
      active = false;
      mapRef.current?.destroy();
      mapRef.current = null;
      markerRef.current = null;
      geocoderRef.current = null;
      placeSearchRef.current = null;
    };
  }, []);

  const handleSearch = () => {
    const keyword = query.trim();
    const placeSearch = placeSearchRef.current;
    if (!keyword || !placeSearch) {
      return;
    }
    setSearchStatus('searching');
    placeSearch.search(keyword, (status, result) => {
      if (status !== 'complete' || typeof result === 'string') {
        setCandidates([]);
        setSearchStatus('failed');
        return;
      }
      const nextCandidates =
        result.poiList?.pois
          ?.map((poi, index) => mapPoiToCandidate(poi, index, keyword))
          .filter((item): item is LocationCandidate => item !== null) ?? [];
      setCandidates(nextCandidates);
      setSearchStatus(nextCandidates.length > 0 ? 'idle' : 'empty');
    });
  };

  const handleCandidateClick = (candidate: LocationCandidate) => {
    setSelection(
      buildSelection(
        candidate.position,
        candidate.name,
        copy.selectedDescriptionTemplate(candidate.address, ''),
      ),
    );
    markerRef.current?.setPosition(candidate.position);
    mapRef.current?.setCenter(candidate.position);
  };

  const handleLocate = () => {
    if (typeof navigator !== 'undefined' && isWechatUserAgent(navigator.userAgent)) {
      setLocationHint(copy.wechatLocatePendingDescription);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationHint(copy.locateFailedDescription);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        selectPosition([position.coords.longitude, position.coords.latitude]);
        setLocationHint(null);
      },
      () => {
        setLocating(false);
        setLocationHint(copy.locateFailedDescription);
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 10_000 },
    );
  };

  const handleConfirm = () => {
    if (!draft || !selection || typeof window === 'undefined') {
      return;
    }
    savePublishPendingStoreDraft(
      window.sessionStorage,
      applyPublishLocationSelection(draft, selection),
    );
    goBack();
  };

  const canConfirm = draft !== null && selection !== null;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-32">
      {/* Step Header */}
      <PublishStepHeader onBack={goBack} title={copy.title} />

      {/* 紧凑而精致的头部简介区 */}
      <section className="px-5 pt-3.5 pb-1">
        <p className="text-[12px] leading-relaxed text-sy-text-secondary">{copy.description}</p>
      </section>

      {/* 极简药丸型发光搜索栏 */}
      <section className="mt-2 px-4">
        <div className="flex h-11 items-center gap-2 rounded-full bg-sy-primary/[0.04] px-3.5 ring-1 ring-sy-primary/10 transition-all duration-300 focus-within:bg-white focus-within:shadow-sy-sm focus-within:ring-sy-primary/40">
          <Search aria-hidden="true" className="size-4 shrink-0 text-sy-text-placeholder" />
          <input
            aria-label={copy.searchAriaLabel}
            className="min-w-0 flex-1 bg-transparent text-[13px] text-sy-text outline-none placeholder:text-sy-text-placeholder [&::-webkit-search-cancel-button]:hidden"
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                handleSearch();
              }
            }}
            placeholder={copy.searchPlaceholder}
            type="search"
            value={query}
          />
          {query.length > 0 ? (
            <button
              aria-label={copy.clearSearchLabel}
              className="grid size-7 place-items-center rounded-full text-sy-text-placeholder transition-transform hover:text-sy-text active:scale-90"
              onClick={() => {
                setQuery('');
                setCandidates([]);
                setSearchStatus('idle');
              }}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
          <button
            className="h-7 shrink-0 rounded-full bg-sy-primary px-3 text-[11px] font-semibold text-sy-primary-foreground shadow-sy-sm transition-transform active:scale-95 disabled:opacity-50"
            disabled={mapStatus !== 'ready'}
            onClick={handleSearch}
            type="button"
          >
            {copy.searchAction}
          </button>
        </div>
      </section>

      <LocationMapPanel
        locating={locating}
        mapContainerRef={mapContainerRef}
        mapStatus={mapStatus}
        onLocate={handleLocate}
      />

      <SelectedLocationCard locationHint={locationHint} selection={selection} />

      <LocationCandidateSection
        candidates={candidates}
        onCandidateClick={handleCandidateClick}
        searchStatus={searchStatus}
      />

      <LocationConfirmBar canConfirm={canConfirm} onConfirm={handleConfirm} />
    </div>
  );
}
