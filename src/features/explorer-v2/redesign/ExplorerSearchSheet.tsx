'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crosshair,
  Droplets,
  Flag,
  Globe2,
  Leaf,
  MapPin,
  Mountain,
  Route,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { ProximityOpportunity } from './proximityResupplyEngine';
import { StackSlideView } from '@/components/carnet/v2/CarnetDrawerMotion';
import type { CountryEntry } from '../sheet/context';
import type { PoiItem } from '../data/hooks';
import type { PokedexSpeciesItem } from '../data/unifiedLayersHooks';
import { resolvePoiPresentation } from '../poiTaxonomy';
import { renderPoiIcon } from './lenses/ExplorerPoiDetailView';
import type {
  ExplorerBottleItem,
  ExplorerCarnetItem,
  ExplorerClubItem,
} from './lenses/CommunityCategoryLenses';
import type { UnifiedOutdoorRoute } from './lenses/ActivitiesCategoryLenses';
import { haversineKm } from './planner/plannerGeometry';
import { haptic } from '../state/haptics';

export type ExplorerSearchResultKind =
  | 'country'
  | 'poi'
  | 'route'
  | 'species'
  | 'carnet'
  | 'club'
  | 'bottle';

export type SearchFilterLens = 'all' | 'poi' | 'route' | 'species' | 'community' | 'country';

export interface ExplorerSearchResultItem {
  id: string;
  kind: ExplorerSearchResultKind;
  title: string;
  meta?: string | null;
  coordinates?: [number, number] | null;
  distanceKm?: number | null;
  iso?: string;
  taxonId?: number;
  routeId?: number;
  poiId?: string;
  poiKind?: string;
  poiSubtype?: string | null;
  elevationM?: number | null;
}

export interface ExplorerSearchSheetProps {
  center: [number, number];
  userCoords?: [number, number] | null;
  locationLabel?: string;
  countries: readonly CountryEntry[];
  pois?: readonly PoiItem[];
  routes?: readonly UnifiedOutdoorRoute[];
  species: readonly PokedexSpeciesItem[];
  carnets: readonly ExplorerCarnetItem[];
  clubs: readonly ExplorerClubItem[];
  bottles: readonly ExplorerBottleItem[];
  opportunities?: readonly ProximityOpportunity[];
  onPickResult: (result: ExplorerSearchResultItem) => void;
  onFocusCoordinates?: (coords: [number, number], label?: string) => void;
  onClose: () => void;
}

interface RemoteSearchResponse {
  places?: Array<{
    id: string;
    name: string;
    admin1?: string | null;
    country?: string | null;
    lat: number;
    lon: number;
    elevationM?: number | null;
  }>;
  results?: Array<{
    id: string;
    name: string;
    kind?: string;
    subtype?: string | null;
    lat?: number;
    lon?: number;
    distanceKm?: number;
  }>;
  routes?: Array<{
    id: number;
    name?: string | null;
    ref?: string | null;
    distance_km?: number | null;
    distanceKm?: number | null;
  }>;
}

interface GeocodeResponse {
  matches?: Array<{
    label?: string;
    name?: string;
    lat: number;
    lon: number;
  }>;
}

const FILTER_LENSES: ReadonlyArray<{
  id: SearchFilterLens;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'all', label: 'Tout autour', icon: <Compass size={16} aria-hidden="true" /> },
  { id: 'poi', label: 'Lieux & sommets', icon: <MapPin size={16} aria-hidden="true" /> },
  { id: 'route', label: 'Sentiers & GR', icon: <Route size={16} aria-hidden="true" /> },
  { id: 'species', label: 'Faune & Flore', icon: <Leaf size={16} aria-hidden="true" /> },
  { id: 'community', label: 'Clubs & Communauté', icon: <Users size={16} aria-hidden="true" /> },
  { id: 'country', label: 'Pays proches', icon: <Globe2 size={16} aria-hidden="true" /> },
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const CONTINENT_FR: Readonly<Record<string, string>> = {
  africa: 'Afrique',
  antarctica: 'Antarctique',
  asia: 'Asie',
  europe: 'Europe',
  'north america': 'Amérique du Nord',
  oceania: 'Océanie',
  'south america': 'Amérique du Sud',
  'seven seas (open ocean)': 'Océans',
};

function translateContinent(continent: string | null | undefined): string | null {
  if (!continent) return null;
  const trimmed = continent.trim();
  if (!trimmed) return null;
  return CONTINENT_FR[trimmed.toLowerCase()] ?? trimmed;
}

function formatDist(km: number | null | undefined): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.max(10, Math.round(km * 1000))} m`;
  if (km < 100) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

function iconForKind(kind: ExplorerSearchResultKind) {
  switch (kind) {
    case 'country':
      return <Globe2 size={15} aria-hidden="true" />;
    case 'route':
      return <Route size={15} aria-hidden="true" />;
    case 'species':
      return <Leaf size={15} aria-hidden="true" />;
    case 'carnet':
      return <BookOpen size={15} aria-hidden="true" />;
    case 'club':
      return <Flag size={15} aria-hidden="true" />;
    case 'bottle':
      return <Send size={15} aria-hidden="true" />;
    default:
      return <MapPin size={15} aria-hidden="true" />;
  }
}

function labelForKind(kind: ExplorerSearchResultKind): string {
  switch (kind) {
    case 'country':
      return 'Pays';
    case 'route':
      return 'Trace';
    case 'species':
      return 'Pokédex';
    case 'carnet':
      return 'Carnet';
    case 'club':
      return 'Club';
    case 'bottle':
      return 'Bouteille';
    default:
      return 'Lieu';
  }
}

function matchesLens(kind: ExplorerSearchResultKind, lens: SearchFilterLens): boolean {
  if (lens === 'all') return true;
  if (lens === 'community') return kind === 'club' || kind === 'carnet' || kind === 'bottle';
  return kind === lens;
}

export function ExplorerSearchSheet({
  center,
  userCoords = null,
  locationLabel,
  countries,
  pois = [],
  routes = [],
  species,
  carnets,
  clubs,
  bottles,
  opportunities = [],
  onPickResult,
  onFocusCoordinates,
  onClose,
}: ExplorerSearchSheetProps) {
  const [query, setQuery] = useState('');
  const [activeLens, setActiveLens] = useState<SearchFilterLens>('all');
  const [remoteItems, setRemoteItems] = useState<ExplorerSearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const anchor = userCoords ?? center;

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Multi-source debounced remote search: /api/explorer/v2/search + /api/geocode
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteItems([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          q: trimmed,
          lat: String(anchor[1]),
          lng: String(anchor[0]),
        });
        const [searchRes, geoRes] = await Promise.all([
          fetch(`/api/explorer/v2/search?${qs.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          }).catch(() => null),
          fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          }).catch(() => null),
        ]);

        const mapped: ExplorerSearchResultItem[] = [];

        if (searchRes?.ok) {
          const json = (await searchRes.json()) as RemoteSearchResponse;

          for (const place of (json.places ?? []).slice(0, 8)) {
            if (Number.isFinite(place.lon) && Number.isFinite(place.lat)) {
              const dist = haversineKm(anchor[1], anchor[0], place.lat, place.lon);
              const metaParts = [place.admin1, place.country, formatDist(dist)].filter(Boolean);
              mapped.push({
                id: `place-${place.id}`,
                kind: 'poi',
                poiId: place.id,
                poiKind: 'place',
                poiSubtype: 'village',
                elevationM: place.elevationM ?? null,
                title: place.name,
                meta: metaParts.join(' · ') || 'Localité',
                coordinates: [place.lon, place.lat],
                distanceKm: dist,
              });
            }
          }

          for (const r of (json.routes ?? []).slice(0, 6)) {
            const km = r.distance_km ?? r.distanceKm ?? null;
            mapped.push({
              id: `route-${r.id}`,
              kind: 'route',
              routeId: r.id,
              title: r.name?.trim() || r.ref?.trim() || `Itinéraire #${r.id}`,
              meta: km != null ? `${km.toFixed(1)} km` : 'Itinéraire',
            });
          }

          for (const poi of (json.results ?? []).slice(0, 10)) {
            const coords: [number, number] | null =
              typeof poi.lon === 'number' &&
              typeof poi.lat === 'number' &&
              Number.isFinite(poi.lon) &&
              Number.isFinite(poi.lat)
                ? [poi.lon, poi.lat]
                : null;
            const pres = resolvePoiPresentation(poi.kind, poi.subtype);
            const dist =
              typeof poi.distanceKm === 'number' && Number.isFinite(poi.distanceKm)
                ? poi.distanceKm
                : coords
                  ? haversineKm(anchor[1], anchor[0], coords[1], coords[0])
                  : null;
            const distLabel = formatDist(dist);
            mapped.push({
              id: `poi-${poi.id}`,
              kind: 'poi',
              poiId: poi.id,
              poiKind: poi.kind ?? 'place',
              poiSubtype: poi.subtype ?? null,
              title: poi.name,
              meta: distLabel ? `${pres.shortBadge} · ${distLabel}` : pres.shortBadge,
              coordinates: coords,
              distanceKm: dist,
            });
          }
        }

        if (geoRes?.ok) {
          const geoJson = (await geoRes.json()) as GeocodeResponse;
          for (const m of (geoJson.matches ?? []).slice(0, 6)) {
            if (!Number.isFinite(m.lat) || !Number.isFinite(m.lon)) continue;
            const label = (m.label || m.name || '').trim();
            if (!label) continue;
            const dist = haversineKm(anchor[1], anchor[0], m.lat, m.lon);
            mapped.push({
              id: `geo-${m.lat.toFixed(4)}-${m.lon.toFixed(4)}`,
              kind: 'poi',
              poiKind: 'place',
              title: label,
              meta: `Lieu · ${formatDist(dist) ?? ''}`.replace(/ · $/, ''),
              coordinates: [m.lon, m.lat],
              distanceKm: dist,
            });
          }
        }

        if (!controller.signal.aborted) {
          setRemoteItems(mapped);
        }
      } catch {
        if (!controller.signal.aborted) setRemoteItems([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, anchor]);

  // Countries sorted by proximity to user/map position (NEVER alphabetical Afghanistan!)
  const proximityCountries = useMemo(() => {
    return countries
      .map((c) => ({
        country: c,
        dist: c.center ? haversineKm(anchor[1], anchor[0], c.center[1], c.center[0]) : 99_999,
      }))
      .sort((a, b) => a.dist - b.dist);
  }, [anchor, countries]);

  // Build local position-coherent suggestions & instant matches
  const localItems = useMemo<ExplorerSearchResultItem[]>(() => {
    const q = normalize(query);
    const out: ExplorerSearchResultItem[] = [];

    // 1. Nearby POIs (sorted by distance to anchor)
    const rankedPois = pois
      .map((p) => ({
        p,
        dist: haversineKm(anchor[1], anchor[0], p.lat, p.lon),
      }))
      .sort((a, b) => a.dist - b.dist);

    for (const { p, dist } of rankedPois) {
      const pres = resolvePoiPresentation(p.kind, p.subtype);
      if (q && !normalize(`${p.name} ${pres.label}`).includes(q)) continue;
      const parts = [
        pres.shortBadge,
        p.ele_m != null ? `${Math.round(p.ele_m)} m` : null,
        formatDist(dist),
      ].filter(Boolean);
      out.push({
        id: `poi-${p.id}`,
        kind: 'poi',
        poiId: p.id,
        poiKind: p.kind,
        poiSubtype: p.subtype,
        elevationM: p.ele_m,
        title: p.name,
        meta: parts.join(' · '),
        coordinates: [p.lon, p.lat],
        distanceKm: dist,
      });
      if (!q && out.length >= 6) break;
      if (q && out.length >= 10) break;
    }

    // 2. Nearby Routes / GR / Trails
    const rankedRoutes = routes
      .map((r) => ({
        r,
        dist: r.centerCoord
          ? haversineKm(anchor[1], anchor[0], r.centerCoord[1], r.centerCoord[0])
          : 99_999,
      }))
      .sort((a, b) => a.dist - b.dist);

    let routeCount = 0;
    for (const { r, dist } of rankedRoutes) {
      const title = r.name?.trim() || r.ref?.trim() || `Parcours #${r.id}`;
      if (q && !normalize(`${title} ${r.ref ?? ''} ${r.discipline}`).includes(q)) continue;
      const parts = [
        r.distance_km != null ? `${r.distance_km.toFixed(1)} km` : null,
        r.elev_gain_m != null ? `+${Math.round(r.elev_gain_m)} m` : null,
        dist < 5000 ? formatDist(dist) : null,
      ].filter(Boolean);
      out.push({
        id: `route-${r.id}`,
        kind: 'route',
        routeId: r.id,
        title,
        meta: parts.join(' · ') || 'Itinéraire',
        coordinates: r.centerCoord ?? null,
        distanceKm: dist < 5000 ? dist : null,
      });
      routeCount += 1;
      if (!q && routeCount >= 5) break;
      if (q && routeCount >= 8) break;
    }

    // 3. Local Pokédex species
    let spCount = 0;
    for (const sp of species) {
      if (q && !normalize(`${sp.commonName} ${sp.scientificName}`).includes(q)) continue;
      out.push({
        id: `species-${sp.taxonId}`,
        kind: 'species',
        taxonId: sp.taxonId,
        title: sp.commonName,
        meta: sp.scientificName,
      });
      spCount += 1;
      if (!q && spCount >= 4) break;
      if (q && spCount >= 8) break;
    }

    // 4. Community (Clubs, Bottles, Carnets)
    let commCount = 0;
    for (const club of clubs) {
      if (q && !normalize(`${club.name} ${club.locationLabel ?? ''}`).includes(q)) continue;
      const dist = club.coordinates
        ? haversineKm(anchor[1], anchor[0], club.coordinates[1], club.coordinates[0])
        : null;
      out.push({
        id: `club-${club.id}`,
        kind: 'club',
        title: club.name,
        meta: [club.locationLabel ?? 'Club', formatDist(dist)].filter(Boolean).join(' · '),
        coordinates: club.coordinates ?? null,
        distanceKm: dist,
      });
      commCount += 1;
      if (!q && commCount >= 3) break;
    }

    for (const b of bottles) {
      if (q && !normalize(`${b.name} ${b.destination ?? ''} ${b.countryIso ?? ''}`).includes(q)) continue;
      const dist = b.coordinates
        ? haversineKm(anchor[1], anchor[0], b.coordinates[1], b.coordinates[0])
        : null;
      out.push({
        id: `bottle-${b.id}`,
        kind: 'bottle',
        title: b.name,
        meta: [b.countryIso ? b.countryIso.toUpperCase() : 'Bouteille', formatDist(dist)]
          .filter(Boolean)
          .join(' · '),
        coordinates: b.coordinates ?? null,
        distanceKm: dist,
      });
      if (!q && out.length >= 22) break;
    }

    for (const carnet of carnets) {
      if (q && !normalize(`${carnet.title} ${carnet.destination ?? ''}`).includes(q)) continue;
      out.push({
        id: `carnet-${carnet.id}`,
        kind: 'carnet',
        title: carnet.title,
        meta: carnet.destination ?? 'Carnet',
        coordinates: carnet.coordinates ?? null,
      });
      if (!q && out.length >= 25) break;
    }

    // 5. Closest Countries (coherent with current position)
    let cCount = 0;
    for (const { country: c, dist } of proximityCountries) {
      if (q && !normalize(c.name).includes(q) && normalize(c.iso) !== q) continue;
      out.push({
        id: `country-${c.iso}`,
        kind: 'country',
        iso: c.iso,
        title: c.name,
        meta: [translateContinent(c.continent) ?? c.iso, dist < 20_000 ? formatDist(dist) : null]
          .filter(Boolean)
          .join(' · '),
        coordinates: c.center,
        distanceKm: dist < 20_000 ? dist : null,
      });
      cCount += 1;
      if (!q && cCount >= 5) break;
      if (q && cCount >= 6) break;
    }

    return out;
  }, [anchor, bottles, carnets, clubs, pois, proximityCountries, query, routes, species]);

  const combined = useMemo(() => {
    const seen = new Set<string>();
    const list: ExplorerSearchResultItem[] = [];
    for (const item of [...localItems, ...remoteItems]) {
      if (!matchesLens(item.kind, activeLens)) continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      list.push(item);
    }
    return list.sort((a, b) => {
      const da = a.distanceKm ?? 50_000;
      const db = b.distanceKm ?? 50_000;
      return da - db;
    });
  }, [activeLens, localItems, remoteItems]);

  return (
    <StackSlideView stackKey="explorer-search">
      <div
        data-testid="xp20-search-sheet"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          maxHeight: '100%',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* Sticky search header */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 12px 10px',
            background: 'rgba(249, 248, 244, 0.94)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderBottom: '0.5px solid rgba(23, 64, 44, 0.08)',
          }}
        >
          <div
            className="club-search-box-v2"
            style={{
              flex: '1 1 auto',
              minWidth: 0,
              height: 40,
              padding: '0 12px',
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255, 255, 255, 0.9)',
              border: '0.5px solid rgba(23, 64, 44, 0.16)',
            }}
          >
            <Search size={15} color="#17402C" aria-hidden="true" style={{ flex: 'none' }} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locationLabel
                  ? `Autour de ${locationLabel} : lieu, GR, espèce…`
                  : 'Lieu, sommet, trace, espèce, club…'
              }
              aria-label="Rechercher un lieu, un itinéraire, une espèce ou un club"
              style={{
                flex: '1 1 auto',
                minWidth: 0,
                border: 0,
                outline: 'none',
                background: 'transparent',
                fontSize: 13.5,
                fontWeight: 600,
                color: '#172B24',
              }}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  border: 0,
                  background: 'rgba(23, 64, 44, 0.1)',
                  color: '#17402C',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flex: 'none',
                }}
              >
                <X size={12} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            className="xp20-close-pill"
            onClick={onClose}
            aria-label="Fermer la recherche"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Results list */}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            padding: '10px 12px calc(82px + var(--safe-bottom, 0px))',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          {/* Alertes prévisionnelles ravitaillement & lieux remarquables à proximité */}
          {!query.trim() && opportunities.length > 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0 4px',
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: '#17402C',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                <Sparkles size={12} aria-hidden="true" />
                <span>Ravitaillement &amp; lieux remarquables proches</span>
              </div>
              {opportunities.map((opp) => {
                const isWater = opp.kind === 'resupply_water';
                const isShop = opp.kind === 'resupply_shop';
                const tintBg = isWater
                  ? 'rgba(221, 231, 238, 0.85)'
                  : isShop
                    ? 'rgba(251, 241, 220, 0.9)'
                    : 'rgba(235, 242, 236, 0.9)';
                const tintColor = isWater ? '#2C4C5E' : isShop ? '#8F671E' : '#17402C';
                return (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => {
                      haptic('pin');
                      onPickResult({
                        id: `poi-${opp.poiId}`,
                        kind: 'poi',
                        poiId: opp.poiId,
                        poiKind: opp.poiKind,
                        poiSubtype: opp.poiSubtype,
                        elevationM: opp.elevationM,
                        title: opp.title,
                        meta: opp.reason,
                        coordinates: opp.coordinates,
                        distanceKm: opp.distanceM / 1000,
                      });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      padding: '10px 11px',
                      borderRadius: 16,
                      border: '0.5px solid rgba(23, 64, 44, 0.14)',
                      background: tintBg,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 999,
                        background: 'rgba(255, 255, 255, 0.85)',
                        color: tintColor,
                        display: 'grid',
                        placeItems: 'center',
                        flex: 'none',
                      }}
                    >
                      {isWater ? (
                        <Droplets size={15} aria-hidden="true" />
                      ) : isShop ? (
                        <ShoppingBag size={15} aria-hidden="true" />
                      ) : (
                        <Mountain size={15} aria-hidden="true" />
                      )}
                    </span>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#172B24',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {opp.title}
                      </strong>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: tintColor,
                        }}
                      >
                        {opp.reason}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 4px 2px',
              fontSize: 11,
              fontWeight: 700,
              color: '#56665D',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            <span>
              {query.trim()
                ? `${combined.length} résultat${combined.length > 1 ? 's' : ''}`
                : locationLabel
                  ? `Autour de ${locationLabel}`
                  : 'Autour de votre position'}
            </span>
            {loading ? <span>Recherche…</span> : null}
          </div>

          {combined.length === 0 ? (
            <div
              className="club-glass-card"
              style={{
                padding: '22px 14px',
                borderRadius: 18,
                textAlign: 'center',
                color: '#56665D',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              Aucun résultat dans ce filtre. Essayez un autre sous-volet ou un autre mot-clé.
            </div>
          ) : (
            combined.slice(0, 24).map((item) => (
              <div
                key={item.id}
                className="club-glass-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 16,
                  border: '0.5px solid rgba(23, 43, 36, 0.08)',
                  background: 'rgba(255, 255, 255, 0.88)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    haptic('pin');
                    onPickResult(item);
                  }}
                  style={{
                    flex: '1 1 auto',
                    minWidth: 0,
                    border: 0,
                    padding: 0,
                    background: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      background: 'rgba(23, 64, 44, 0.09)',
                      color: '#17402C',
                      display: 'grid',
                      placeItems: 'center',
                      flex: 'none',
                    }}
                  >
                    {item.kind === 'poi' && item.poiKind
                      ? (() => {
                          const pres = resolvePoiPresentation(item.poiKind, item.poiSubtype);
                          return renderPoiIcon(pres.iconKey, 15, pres.color);
                        })()
                      : iconForKind(item.kind)}
                  </span>
                  <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong
                      style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: '#172B24',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.title}
                    </strong>
                    {item.meta ? (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#56665D',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.meta}
                      </span>
                    ) : null}
                  </span>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: 'rgba(23, 64, 44, 0.07)',
                      color: '#17402C',
                      fontSize: 10.5,
                      fontWeight: 700,
                      flex: 'none',
                    }}
                  >
                    {labelForKind(item.kind)}
                  </span>
                </button>

                {/* Interconnectivité carte directe sans fermer la recherche */}
                {item.coordinates && onFocusCoordinates ? (
                  <button
                    type="button"
                    aria-label={`Centrer la carte sur ${item.title}`}
                    title="Voir sur la carte"
                    onClick={() => {
                      haptic('pin');
                      onFocusCoordinates(item.coordinates!, item.title);
                    }}
                    style={{
                      width: 32,
                      height: 32,
                      padding: 0,
                      borderRadius: 999,
                      border: '0.5px solid rgba(23, 64, 44, 0.14)',
                      background: 'rgba(240, 245, 238, 0.9)',
                      color: '#17402C',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                      flex: 'none',
                    }}
                  >
                    <Crosshair size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))
          )}
        </div>

        {/* Sous-volets filtres icônes pures ancrés en BAS À DROITE (SlotShell grammar) */}
        <div
          style={{
            position: 'absolute',
            right: 10,
            bottom: 'calc(10px + var(--safe-bottom, 0px))',
            zIndex: 20,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: 4,
            borderRadius: 9999,
            background: 'rgba(255, 255, 255, 0.86)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '0.5px solid rgba(23, 43, 36, 0.14)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.94), 0 8px 24px rgba(23, 64, 44, 0.14)',
          }}
          role="tablist"
          aria-label="Filtrer les résultats de recherche"
        >
          {FILTER_LENSES.map((lens) => {
            const selected = activeLens === lens.id;
            return (
              <button
                key={lens.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={lens.label}
                title={lens.label}
                onClick={() => {
                  haptic('tab');
                  setActiveLens(lens.id);
                }}
                style={{
                  width: 38,
                  height: 34,
                  padding: 0,
                  border: 0,
                  borderRadius: 9999,
                  background: selected ? '#17402C' : 'transparent',
                  color: selected ? '#FFFFFF' : '#56665D',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease, color 0.2s ease',
                }}
              >
                {lens.icon}
              </button>
            );
          })}
        </div>
      </div>
    </StackSlideView>
  );
}
