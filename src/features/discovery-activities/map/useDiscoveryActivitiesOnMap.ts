'use client';

import { useEffect, useRef, useState } from 'react';
import { Marker, type Map as MapLibreMap } from 'maplibre-gl';
import type { DiscoveryActivity } from '../types';
import { createDiscoveryPoiMarkerElement } from '../poiVisuals';

interface UseDiscoveryActivitiesOnMapOptions {
  map: MapLibreMap | null;
  enabled?: boolean;
  compact?: boolean;
  minZoom?: number;
  limit?: number;
  selectedActivityId?: string | null;
  onSelectActivity?: (activity: DiscoveryActivity) => void;
}

/**
 * Attache automatiquement les POIs d'Activités Découverte (Wiki × Reddit) sur n'importe quelle
 * instance MapLibre LKDV (`CarnetMap`, `ClubMap`, `CampMap`, `ExploreWorldMap`, `ExplorerV2`),
 * avec icône et couleur exactes par type d'activité, déduplication de bbox et nettoyage déterministe.
 */
export function useDiscoveryActivitiesOnMap({
  map,
  enabled = true,
  compact = true,
  minZoom = 4,
  limit = 32,
  selectedActivityId = null,
  onSelectActivity,
}: UseDiscoveryActivitiesOnMapOptions) {
  const [activities, setActivities] = useState<DiscoveryActivity[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<DiscoveryActivity | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const lastBboxKeyRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectActivity);
  onSelectRef.current = onSelectActivity;

  useEffect(() => {
    if (!map || !enabled || typeof fetch !== 'function') {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      lastBboxKeyRef.current = null;
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    let activeAbort: AbortController | null = null;

    const loadInView = () => {
      if (cancelled) return;
      try {
        const zoom = typeof map.getZoom === 'function' ? map.getZoom() : 10;
        if (zoom < minZoom) {
          setActivities([]);
          lastBboxKeyRef.current = null;
          return;
        }
        const bounds = typeof map.getBounds === 'function' ? map.getBounds() : null;
        if (!bounds) return;
        const west = bounds.getWest();
        const south = bounds.getSouth();
        const east = bounds.getEast();
        const north = bounds.getNorth();
        if (
          !Number.isFinite(west) ||
          !Number.isFinite(south) ||
          !Number.isFinite(east) ||
          !Number.isFinite(north)
        ) {
          return;
        }

        const spanLon = east - west;
        const useGlobal = zoom < 4.2 || spanLon >= 340 || spanLon <= 0;
        // Quantifie la bbox (1 décimale à zoom moyen, 2 décimales à fort zoom) pour maximiser
        // le taux de hit cache CDN (`s-maxage=30`) à grande échelle.
        const step = zoom < 9 ? 10 : 100;
        const qFloor = (v: number) => Math.floor(v * step) / step;
        const qCeil = (v: number) => Math.ceil(v * step) / step;
        const clampedWest = Math.max(-180, Math.min(180, qFloor(west)));
        const clampedEast = Math.max(-180, Math.min(180, qCeil(east)));
        const clampedSouth = Math.max(-85, Math.min(85, qFloor(south)));
        const clampedNorth = Math.max(-85, Math.min(85, qCeil(north)));
        const dec = zoom < 9 ? 1 : 2;

        const key = useGlobal
          ? 'global'
          : `${clampedWest.toFixed(dec)},${clampedSouth.toFixed(dec)},${clampedEast.toFixed(dec)},${clampedNorth.toFixed(dec)}`;
        if (key === lastBboxKeyRef.current) return;
        lastBboxKeyRef.current = key;

        activeAbort?.abort();
        const ctrl = new AbortController();
        activeAbort = ctrl;

        const qs = new URLSearchParams({
          limit: String(limit),
          sort: 'score',
        });
        if (!useGlobal) {
          qs.set('bbox', key);
        }

        void fetch(`/api/discovery-activities?${qs.toString()}`, { signal: ctrl.signal })
          .then((res) => (res.ok ? res.json() : null))
          .then((json: { activities?: DiscoveryActivity[] } | null) => {
            if (cancelled || !json || !Array.isArray(json.activities)) return;
            setActivities(json.activities);
          })
          .catch(() => {
            /* ignore abort / offline */
          });
      } catch {
        /* map not ready */
      }
    };

    const scheduleLoad = () => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(loadInView, 280);
    };

    loadInView();
    map.on('moveend', scheduleLoad);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      activeAbort?.abort();
      try {
        map.off('moveend', scheduleLoad);
      } catch {
        /* ignore */
      }
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [map, enabled, minZoom, limit]);

  useEffect(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (!map || !enabled || activities.length === 0) return;

    const activeId = selectedActivityId ?? selectedActivity?.id ?? null;
    const created: Marker[] = [];
    for (const act of activities) {
      if (!Number.isFinite(act.lon) || !Number.isFinite(act.lat)) continue;
      const el = createDiscoveryPoiMarkerElement(act, {
        compact,
        selected: activeId === act.id,
        onClick: () => {
          setSelectedActivity(act);
          onSelectRef.current?.(act);
        },
      });
      try {
        const marker = new Marker({ element: el, anchor: 'center' })
          .setLngLat([act.lon, act.lat])
          .addTo(map);
        created.push(marker);
      } catch {
        /* ignore */
      }
    }
    markersRef.current = created;

    return () => {
      created.forEach((m) => m.remove());
    };
  }, [map, enabled, activities, compact, selectedActivity?.id, selectedActivityId]);

  return {
    activities,
    selectedActivity,
    setSelectedActivity,
    upsertActivity: (act: DiscoveryActivity) => {
      setActivities((prev) => {
        const exists = prev.some((a) => a.id === act.id);
        return exists ? prev.map((a) => (a.id === act.id ? act : a)) : [act, ...prev];
      });
      setSelectedActivity((prev) => (prev?.id === act.id ? act : prev));
    },
    updateActivityInList: (updated: DiscoveryActivity) => {
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedActivity((prev) => (prev?.id === updated.id ? updated : prev));
    },
  };
}
