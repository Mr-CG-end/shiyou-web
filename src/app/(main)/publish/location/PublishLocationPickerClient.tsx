'use client';

import { AlertCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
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
    locationDescription: name,
    longitude: position[0],
    name,
  };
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
    router.back();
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
      return;
    }
    setDraft(readPublishPendingStoreDraft(window.sessionStorage));
    const config = getAmapConfig();
    if (!config.ok) {
      setMapStatus('missing_key');
      return;
    }

    let active = true;
    void loadAmap()
      .then((AMap) => {
        const container = mapContainerRef.current;
        if (!active || !container) {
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
      })
      .catch(() => {
        if (active) {
          setMapStatus('load_failed');
        }
      });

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
          ?.map((poi, index): LocationCandidate | null => {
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
          })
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

  const mapUnavailable = mapStatus === 'missing_key' || mapStatus === 'load_failed';
  const unavailableDescription =
    mapStatus === 'missing_key' ? copy.missingKeyDescription : copy.loadFailedDescription;

  return (
    <div className="flex min-h-dvh flex-col bg-sy-bg pb-28">
      <PublishStepHeader onBack={goBack} title={copy.title} />

      <section className="px-4 py-4">
        <h1 className="text-[17px] font-bold text-sy-text">{copy.title}</h1>
        <p className="mt-1 text-[13px] leading-5 text-sy-text-secondary">{copy.description}</p>
      </section>

      <section className="px-4">
        <div className="flex h-11 items-center gap-2 rounded-sy-full bg-sy-bg-card px-3 shadow-sy-sm ring-1 ring-sy-border focus-within:ring-sy-primary">
          <Search aria-hidden="true" className="size-4 shrink-0 text-sy-text-placeholder" />
          <input
            aria-label={copy.searchAriaLabel}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-sy-text outline-none"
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
              className="grid size-7 place-items-center rounded-sy-full text-sy-text-placeholder active:bg-sy-primary-light"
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
            className="h-8 rounded-sy-full bg-sy-primary px-3 text-[12px] font-medium text-sy-primary-foreground"
            disabled={mapStatus !== 'ready'}
            onClick={handleSearch}
            type="button"
          >
            {copy.searchAction}
          </button>
        </div>
      </section>

      <section className="mt-3 px-4">
        <div
          aria-label={copy.mapContainerLabel}
          className="relative h-[310px] overflow-hidden rounded-sy-xl bg-sy-brand-bg shadow-sy-sm ring-1 ring-sy-border"
          ref={mapContainerRef}
          role="application"
        >
          {mapStatus === 'loading' ? (
            <div className="flex h-full items-center justify-center text-[13px] text-sy-text-secondary">
              {copy.locatingLabel}
            </div>
          ) : null}
          {mapUnavailable ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
              <AlertCircle aria-hidden="true" className="size-8 text-sy-warning" />
              <h2 className="text-[15px] font-semibold text-sy-text">{copy.fallbackTitle}</h2>
              <p className="text-[12px] leading-5 text-sy-text-secondary">
                {unavailableDescription}
              </p>
            </div>
          ) : null}
          {mapStatus === 'ready' ? (
            <button
              className="absolute right-3 bottom-3 inline-flex h-9 items-center gap-1 rounded-sy-full bg-sy-bg-card px-3 text-[12px] font-medium text-sy-text shadow-sy-sm ring-1 ring-sy-border"
              onClick={handleLocate}
              type="button"
            >
              <LocateFixed aria-hidden="true" className="size-3.5 text-sy-primary" />
              {locating ? copy.locatingLabel : copy.currentLocationAction}
            </button>
          ) : null}
        </div>
      </section>

      <section className="mt-3 px-4">
        <div className="rounded-sy-lg bg-sy-bg-card p-4 shadow-sy-sm ring-1 ring-sy-border">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-sy-full bg-sy-primary-light text-sy-primary">
              <MapPin aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-sy-text-placeholder">{copy.selectedLabel}</p>
              <h2 className="mt-1 truncate text-[15px] font-semibold text-sy-text">
                {selection?.name ?? copy.selectedPlaceholder}
              </h2>
              <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-sy-text-secondary">
                {selection?.address ?? copy.manualHint}
              </p>
            </div>
          </div>
          {locationHint ? (
            <p className="mt-3 rounded-sy-md bg-sy-warning/10 px-3 py-2 text-[12px] text-sy-warning">
              {locationHint}
            </p>
          ) : null}
        </div>
      </section>

      {candidates.length > 0 || searchStatus === 'empty' || searchStatus === 'failed' ? (
        <section aria-label={copy.candidateListLabel} className="mt-3 px-4">
          {candidates.length > 0 ? (
            <ul className="overflow-hidden rounded-sy-lg bg-sy-bg-card shadow-sy-sm ring-1 ring-sy-border">
              {candidates.map((candidate) => (
                <li className="border-b border-sy-border last:border-b-0" key={candidate.id}>
                  <button
                    className="flex w-full items-start gap-3 px-4 py-3 text-left active:bg-sy-primary-light/50"
                    onClick={() => {
                      handleCandidateClick(candidate);
                    }}
                    type="button"
                  >
                    <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sy-primary" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold text-sy-text">
                        {candidate.name}
                      </span>
                      <span className="mt-1 line-clamp-2 text-[12px] leading-5 text-sy-text-secondary">
                        {candidate.address}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-sy-lg bg-sy-bg-card p-4 text-center shadow-sy-sm ring-1 ring-sy-border">
              <h2 className="text-[14px] font-semibold text-sy-text">{copy.searchEmptyTitle}</h2>
              <p className="mt-1 text-[12px] leading-5 text-sy-text-secondary">
                {searchStatus === 'failed'
                  ? copy.loadFailedDescription
                  : copy.searchEmptyDescription}
              </p>
            </div>
          )}
        </section>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-sy-border bg-sy-bg-card/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur">
        <button
          className={
            draft && selection
              ? 'h-12 w-full rounded-sy-full bg-sy-primary text-[15px] font-medium text-sy-primary-foreground shadow-sy-sm transition-colors active:bg-sy-primary-hover'
              : 'h-12 w-full rounded-sy-full bg-sy-primary/40 text-[15px] font-medium text-sy-primary-foreground'
          }
          disabled={!draft || !selection}
          onClick={handleConfirm}
          type="button"
        >
          {copy.confirmAction}
        </button>
      </div>
    </div>
  );
}
