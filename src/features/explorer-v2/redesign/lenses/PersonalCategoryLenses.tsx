'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Flag,
  Footprints,
  MapPin,
  Mountain,
  Navigation,
  Pencil,
  Play,
  Route as RouteIcon,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SlotLens } from '@/components/compte/drawer/SlotShell';
import type { SavedPlace } from '../../state/types';
import { createClient } from '@/lib/supabase/client';

export const PERSONAL_CATEGORY_LENSES: SlotLens[] = [
  {
    id: 'saved',
    label: 'Enregistrés',
    icon: <Bookmark size={14} strokeWidth={2.1} aria-hidden="true" />,
  },
  {
    id: 'created',
    label: 'Créés',
    icon: <Pencil size={14} strokeWidth={2.1} aria-hidden="true" />,
  },
  {
    id: 'completed',
    label: 'Réalisés',
    icon: <Flag size={14} strokeWidth={2.1} aria-hidden="true" />,
  },
];

interface UserTripRow {
  id: string;
  title: string;
  destination: string | null;
  activity: string | null;
  start_date: string | null;
  status: string | null;
  created_at: string | null;
}

interface UserDiscoveryRow {
  id: string;
  title: string;
  category: string | null;
  location_label: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string | null;
}

interface CompletedOutingRow {
  id: string;
  title: string | null;
  activity_type: string | null;
  distance_km: number | null;
  elevation_gain_m: number | null;
  duration_seconds: number | null;
  started_at: string | null;
  start_lat: number | null;
  start_lng: number | null;
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLon = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function formatDistanceLabel(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 20) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}

function formatDurationLabel(seconds: number | null): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h${String(rem).padStart(2, '0')}` : `${h}h`;
}

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  } catch {
    return null;
  }
}

function kindLabel(kind: SavedPlace['kind']): string {
  if (kind === 'route') return 'Parcours';
  if (kind === 'place') return 'Lieu';
  if (kind === 'highlight') return 'À la une';
  return 'Repère';
}

export interface ExplorerPersonalLensProps {
  lensId: 'saved' | 'created' | 'completed';
  active: boolean;
  userId: string | null;
  places: SavedPlace[];
  syncedToCloud: boolean;
  userCoords?: [number, number] | null;
  onSelectPlace: (place: SavedPlace) => void;
  onPlayPlace: (place: SavedPlace) => void;
  onRouteToPlace: (place: SavedPlace) => void;
  onRemovePlace: (place: SavedPlace) => void;
  onImportGpxFile: (file: File) => void;
  onOpenPlanner: () => void;
  onFocusCoordinates: (coords: [number, number], zoom?: number, label?: string) => void;
}

export const ExplorerPersonalLens = React.memo(function ExplorerPersonalLens({
  lensId,
  active,
  userId,
  places,
  syncedToCloud,
  userCoords = null,
  onSelectPlace,
  onPlayPlace,
  onRouteToPlace,
  onRemovePlace,
  onImportGpxFile,
  onOpenPlanner,
  onFocusCoordinates,
}: ExplorerPersonalLensProps) {
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [createdLoading, setCreatedLoading] = useState(false);
  const [createdLoadedFor, setCreatedLoadedFor] = useState<string | null>(null);
  const [userTrips, setUserTrips] = useState<UserTripRow[]>([]);
  const [userDiscoveries, setUserDiscoveries] = useState<UserDiscoveryRow[]>([]);

  const [completedLoading, setCompletedLoading] = useState(false);
  const [completedLoadedFor, setCompletedLoadedFor] = useState<string | null>(null);
  const [completedOutings, setCompletedOutings] = useState<CompletedOutingRow[]>([]);

  useEffect(() => {
    if (!active || lensId !== 'created' || !userId || createdLoadedFor === userId) return;
    let cancelled = false;
    setCreatedLoading(true);
    const supabase = createClient();

    Promise.allSettled([
      supabase
        .from('trips')
        .select('id, title, destination, activity, start_date, status, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('discovery_activities')
        .select('id, title, category, location_label, lat, lng, created_at')
        .eq('created_by', userId)
        .order('created_at', { ascending: false })
        .limit(15),
    ])
      .then(([tripsRes, discRes]) => {
        if (cancelled) return;
        if (tripsRes.status === 'fulfilled' && Array.isArray(tripsRes.value.data)) {
          setUserTrips(tripsRes.value.data as UserTripRow[]);
        }
        if (discRes.status === 'fulfilled' && Array.isArray(discRes.value.data)) {
          setUserDiscoveries(discRes.value.data as UserDiscoveryRow[]);
        }
        setCreatedLoadedFor(userId);
      })
      .finally(() => {
        if (!cancelled) setCreatedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [active, lensId, userId, createdLoadedFor]);

  useEffect(() => {
    if (!active || lensId !== 'completed' || !userId || completedLoadedFor === userId) return;
    let cancelled = false;
    setCompletedLoading(true);
    const supabase = createClient();

    Promise.resolve(
      supabase
        .from('hike_sessions')
        .select('id, title, activity_type, distance_km, elevation_gain_m, duration_seconds, started_at, start_lat, start_lng')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(25),
    )
      .then(({ data }) => {
        if (cancelled) return;
        if (Array.isArray(data)) {
          setCompletedOutings(data as CompletedOutingRow[]);
        }
        setCompletedLoadedFor(userId);
      })
      .catch(() => {
        if (!cancelled) setCompletedLoadedFor(userId);
      })
      .finally(() => {
        if (!cancelled) setCompletedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [active, lensId, userId, completedLoadedFor]);

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? places.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.areaLabel ?? '').toLowerCase().includes(q) ||
            (p.subtype ?? '').toLowerCase().includes(q),
        )
      : places;
    return [...list].sort((a, b) => b.savedAt - a.savedAt);
  }, [places, query]);

  const createdRoutes = useMemo(
    () => places.filter((p) => p.kind === 'route').sort((a, b) => b.savedAt - a.savedAt),
    [places],
  );

  const gpxInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".gpx,.geojson,.json,application/gpx+xml,application/geo+json"
      style={{ display: 'none' }}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          onImportGpxFile(file);
        }
        e.target.value = '';
      }}
    />
  );

  if (lensId === 'saved') {
    return (
      <div className="xp20-lens-stack" data-testid="xp20-personal-saved-lens">
        {gpxInput}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              fontWeight: 600,
              color: syncedToCloud ? '#17402C' : '#56665D',
              padding: '4px 10px',
              borderRadius: 999,
              background: syncedToCloud ? 'rgba(61, 122, 82, 0.12)' : 'rgba(23, 43, 36, 0.06)',
            }}
          >
            {syncedToCloud ? <Cloud size={12} aria-hidden="true" /> : <CloudOff size={12} aria-hidden="true" />}
            {syncedToCloud ? 'Synchronisé' : 'Local'} · {places.length}
          </span>

          <button
            type="button"
            className="xp20-glass-pill xp20-tactile"
            onClick={() => fileInputRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              minHeight: 32,
              padding: '0 12px',
              borderRadius: 999,
              border: '0.5px solid rgba(23, 43, 36, 0.12)',
              background: 'rgba(255, 255, 255, 0.72)',
              color: '#17402C',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Upload size={13} aria-hidden="true" />
            Importer GPX
          </button>
        </div>

        {places.length > 3 ? (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minHeight: 38,
              padding: '0 12px',
              borderRadius: 14,
              background: 'rgba(255, 255, 255, 0.7)',
              border: '0.5px solid rgba(23, 43, 36, 0.1)',
            }}
          >
            <Search size={14} color="#56665D" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer mes lieux enregistrés…"
              aria-label="Filtrer mes lieux enregistrés"
              style={{
                flex: 1,
                border: 0,
                background: 'transparent',
                color: '#172B24',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </label>
        ) : null}

        {filteredSaved.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 8,
              padding: '22px 14px',
              borderRadius: 20,
              background: 'rgba(255, 255, 255, 0.56)',
              border: '0.5px solid rgba(23, 43, 36, 0.08)',
            }}
          >
            <Bookmark size={22} color="#17402C" strokeWidth={1.8} aria-hidden="true" />
            <strong style={{ fontSize: 14, color: '#172B24' }}>
              {query.trim() ? 'Aucun lieu trouvé' : 'Aucun lieu enregistré'}
            </strong>
            <p style={{ margin: 0, fontSize: 12.5, color: '#56665D', lineHeight: 1.4, maxWidth: 260 }}>
              Enregistre des sommets, refuges, bivouacs ou parcours depuis la carte pour les retrouver ici.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredSaved.map((place) => {
              const distKm = userCoords ? haversineKm(userCoords, [place.lng, place.lat]) : null;
              return (
                <div
                  key={place.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: '11px 12px',
                    borderRadius: 18,
                    background: 'rgba(255, 255, 255, 0.68)',
                    border: '0.5px solid rgba(23, 43, 36, 0.1)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 3px 10px rgba(23, 43, 36, 0.05)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPlace(place)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      border: 0,
                      padding: 0,
                      background: 'transparent',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 12,
                        flex: 'none',
                        display: 'grid',
                        placeItems: 'center',
                        background: 'rgba(23, 64, 44, 0.1)',
                        color: '#17402C',
                      }}
                    >
                      {place.kind === 'route' ? (
                        <RouteIcon size={16} aria-hidden="true" />
                      ) : (
                        <MapPin size={16} aria-hidden="true" />
                      )}
                    </span>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong
                        style={{
                          fontSize: 13.5,
                          color: '#172B24',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {place.name}
                      </strong>
                      <span style={{ fontSize: 11.5, color: '#56665D' }}>
                        {[
                          kindLabel(place.kind),
                          place.eleM != null ? `${Math.round(place.eleM)} m` : null,
                          distKm != null ? `à ${formatDistanceLabel(distKm)}` : null,
                          place.areaLabel || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => onPlayPlace(place)}
                      style={{
                        flex: 1,
                        minHeight: 32,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        borderRadius: 999,
                        border: 0,
                        background: '#17402C',
                        color: '#FBFAF6',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Play size={12} fill="currentColor" aria-hidden="true" />
                      Lancer
                    </button>
                    <button
                      type="button"
                      onClick={() => onRouteToPlace(place)}
                      style={{
                        flex: 1,
                        minHeight: 32,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        borderRadius: 999,
                        border: '0.5px solid rgba(23, 43, 36, 0.14)',
                        background: 'rgba(255, 255, 255, 0.78)',
                        color: '#17402C',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Navigation size={12} aria-hidden="true" />
                      Itinéraire
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlace(place)}
                      aria-label={`Retirer ${place.name}`}
                      style={{
                        width: 32,
                        height: 32,
                        flex: 'none',
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: 999,
                        border: '0.5px solid rgba(23, 43, 36, 0.12)',
                        background: 'rgba(255, 255, 255, 0.72)',
                        color: '#56665D',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (lensId === 'created') {
    const totalCreated = createdRoutes.length + userTrips.length + userDiscoveries.length;
    return (
      <div className="xp20-lens-stack" data-testid="xp20-personal-created-lens">
        {gpxInput}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={onOpenPlanner}
            style={{
              flex: 1,
              minHeight: 38,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderRadius: 14,
              border: 0,
              background: '#17402C',
              color: '#FBFAF6',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Pencil size={13} aria-hidden="true" />
            Tracer un itinéraire
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              minHeight: 38,
              padding: '0 14px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderRadius: 14,
              border: '0.5px solid rgba(23, 43, 36, 0.14)',
              background: 'rgba(255, 255, 255, 0.76)',
              color: '#17402C',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Upload size={13} aria-hidden="true" />
            GPX
          </button>
        </div>

        {createdLoading && totalCreated === 0 ? (
          <div style={{ padding: '18px 12px', textAlign: 'center', fontSize: 12.5, color: '#56665D' }}>
            Chargement de tes créations…
          </div>
        ) : totalCreated === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 8,
              padding: '22px 14px',
              borderRadius: 20,
              background: 'rgba(255, 255, 255, 0.56)',
              border: '0.5px solid rgba(23, 43, 36, 0.08)',
            }}
          >
            <Compass size={22} color="#17402C" strokeWidth={1.8} aria-hidden="true" />
            <strong style={{ fontSize: 14, color: '#172B24' }}>Aucune création pour le moment</strong>
            <p style={{ margin: 0, fontSize: 12.5, color: '#56665D', lineHeight: 1.4, maxWidth: 260 }}>
              Tes tracés, carnets de voyage et spots proposés apparaîtront ici dès que tu les crées.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {createdRoutes.map((route) => (
              <button
                key={`route-${route.id}`}
                type="button"
                onClick={() => onSelectPlace(route)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: '0.5px solid rgba(23, 43, 36, 0.1)',
                  background: 'rgba(255, 255, 255, 0.68)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(61, 122, 82, 0.12)',
                    color: '#17402C',
                  }}
                >
                  <RouteIcon size={15} aria-hidden="true" />
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong style={{ fontSize: 13, color: '#172B24', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {route.name}
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>
                    Tracé · {route.areaLabel || 'Itinéraire enregistré'}
                  </span>
                </span>
              </button>
            ))}

            {userTrips.map((trip) => (
              <Link
                key={`trip-${trip.id}`}
                href={`/carnets/${trip.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: '0.5px solid rgba(23, 43, 36, 0.1)',
                  background: 'rgba(255, 255, 255, 0.68)',
                  textDecoration: 'none',
                }}
              >
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(23, 64, 44, 0.1)',
                    color: '#17402C',
                  }}
                >
                  <Mountain size={15} aria-hidden="true" />
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong style={{ fontSize: 13, color: '#172B24', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {trip.title}
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>
                    {[trip.destination || 'Carnet', formatShortDate(trip.start_date)].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </Link>
            ))}

            {userDiscoveries.map((disc) => (
              <button
                key={`disc-${disc.id}`}
                type="button"
                onClick={() => {
                  if (typeof disc.lng === 'number' && typeof disc.lat === 'number') {
                    onFocusCoordinates([disc.lng, disc.lat], 13.5, disc.title);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: '0.5px solid rgba(23, 43, 36, 0.1)',
                  background: 'rgba(255, 255, 255, 0.68)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(185, 138, 46, 0.14)',
                    color: '#7A5A17',
                  }}
                >
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong style={{ fontSize: 13, color: '#172B24', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {disc.title}
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>
                    {[disc.location_label || 'Activité Wiki', formatShortDate(disc.created_at)].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="xp20-lens-stack" data-testid="xp20-personal-completed-lens">
      {!userId ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 8,
            padding: '22px 14px',
            borderRadius: 20,
            background: 'rgba(255, 255, 255, 0.56)',
            border: '0.5px solid rgba(23, 43, 36, 0.08)',
          }}
        >
          <CheckCircle2 size={22} color="#17402C" strokeWidth={1.8} aria-hidden="true" />
          <strong style={{ fontSize: 14, color: '#172B24' }}>Connecte-toi pour voir tes sorties</strong>
          <p style={{ margin: 0, fontSize: 12.5, color: '#56665D', lineHeight: 1.4, maxWidth: 260 }}>
            Retrouve ici toutes tes randonnées, sorties GPS et activités réalisées.
          </p>
        </div>
      ) : completedLoading && completedOutings.length === 0 ? (
        <div style={{ padding: '18px 12px', textAlign: 'center', fontSize: 12.5, color: '#56665D' }}>
          Chargement de tes sorties réalisées…
        </div>
      ) : completedOutings.length === 0 ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 8,
            padding: '22px 14px',
            borderRadius: 20,
            background: 'rgba(255, 255, 255, 0.56)',
            border: '0.5px solid rgba(23, 43, 36, 0.08)',
          }}
        >
          <Footprints size={22} color="#17402C" strokeWidth={1.8} aria-hidden="true" />
          <strong style={{ fontSize: 14, color: '#172B24' }}>Aucune sortie enregistrée</strong>
          <p style={{ margin: 0, fontSize: 12.5, color: '#56665D', lineHeight: 1.4, maxWidth: 260 }}>
            Lance une sortie GPS avec le bouton vert Play pour bâtir ton historique terrain.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {completedOutings.map((outing) => {
            const metrics = [
              outing.distance_km != null ? `${outing.distance_km.toFixed(1).replace('.', ',')} km` : null,
              outing.elevation_gain_m != null && outing.elevation_gain_m > 0
                ? `+${Math.round(outing.elevation_gain_m)} m`
                : null,
              formatDurationLabel(outing.duration_seconds),
              formatShortDate(outing.started_at),
            ]
              .filter(Boolean)
              .join(' · ');
            const hasCoords = typeof outing.start_lng === 'number' && typeof outing.start_lat === 'number';
            return (
              <div
                key={outing.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: '0.5px solid rgba(23, 43, 36, 0.1)',
                  background: 'rgba(255, 255, 255, 0.68)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                }}
              >
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(61, 122, 82, 0.14)',
                    color: '#17402C',
                  }}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                </span>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong
                    style={{
                      fontSize: 13.5,
                      color: '#172B24',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {outing.title?.trim() || 'Sortie outdoor'}
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>{metrics || 'Sortie terminée'}</span>
                </div>
                {hasCoords ? (
                  <button
                    type="button"
                    onClick={() =>
                      onFocusCoordinates(
                        [outing.start_lng as number, outing.start_lat as number],
                        13,
                        outing.title ?? 'Sortie réalisée',
                      )
                    }
                    aria-label="Voir sur la carte"
                    style={{
                      minHeight: 30,
                      padding: '0 10px',
                      borderRadius: 999,
                      border: '0.5px solid rgba(23, 43, 36, 0.12)',
                      background: 'rgba(255, 255, 255, 0.8)',
                      color: '#17402C',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Carte
                  </button>
                ) : (
                  <Link
                    href="/compte"
                    style={{
                      minHeight: 30,
                      padding: '0 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: 999,
                      border: '0.5px solid rgba(23, 43, 36, 0.12)',
                      background: 'rgba(255, 255, 255, 0.8)',
                      color: '#17402C',
                      fontSize: 11.5,
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    Voir
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

export default ExplorerPersonalLens;
