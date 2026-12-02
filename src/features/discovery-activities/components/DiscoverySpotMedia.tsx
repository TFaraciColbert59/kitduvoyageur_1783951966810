'use client';

import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { DiscoveryActivityTypeId } from '../types';
import { resolveDiscoveryPoiVisual } from '../poiVisuals';

export interface DiscoverySpotMediaProps {
  name: string;
  activityType: DiscoveryActivityTypeId;
  lat: number;
  lon: number;
  coverImageUrl?: string | null;
  height?: number;
  zoom?: number;
  showCoordsPill?: boolean;
  children?: React.ReactNode;
}

function latLonToTile(lat: number, lon: number, zoom: number): {
  x: number;
  y: number;
  pinLeftPct: number;
  pinTopPct: number;
} | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const n = 2 ** zoom;
  const xFloat = ((lon + 180) / 360) * n;
  const latRad = (clampedLat * Math.PI) / 180;
  const yFloat =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  const x = Math.floor(xFloat);
  const y = Math.floor(yFloat);
  const pinLeftPct = Math.max(18, Math.min(82, (xFloat - x) * 100));
  const pinTopPct = Math.max(24, Math.min(76, (yFloat - y) * 100));
  return { x, y, pinLeftPct, pinTopPct };
}

function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return null;
}

/**
 * Renders either the activity's real cover photo OR a crisp live OpenStreetMap
 * map tile centered on the exact (lat, lon) with a floating category pin and
 * an offline-safe SVG topographic fallback.
 */
export function DiscoverySpotMedia({
  name,
  activityType,
  lat,
  lon,
  coverImageUrl = null,
  height = 136,
  zoom = 13,
  showCoordsPill = false,
  children,
}: DiscoverySpotMediaProps) {
  const safeCover = sanitizeImageUrl(coverImageUrl);
  const [coverFailed, setCoverFailed] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);

  const visual = useMemo(
    () => resolveDiscoveryPoiVisual(activityType, name),
    [activityType, name],
  );
  const tile = useMemo(() => latLonToTile(lat, lon, zoom), [lat, lon, zoom]);

  const showPhoto = Boolean(safeCover && !coverFailed);
  const tileUrl =
    !showPhoto && tile && !tileFailed
      ? `https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`
      : null;

  return (
    <div
      className="lkdv-disc-media"
      style={{ height }}
    >
      {/* Stylized topographic fallback underneath (zero broken states even offline) */}
      <svg
        className="lkdv-disc-media-topo"
        viewBox="0 0 400 180"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`lkdv-topo-bg-${activityType}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e7f1ea" />
            <stop offset="55%" stopColor="#d8eadf" />
            <stop offset="100%" stopColor="#eef4ec" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill={`url(#lkdv-topo-bg-${activityType})`} />
        <path
          d="M-20 42 C 60 10, 140 80, 220 46 C 300 12, 350 64, 420 34"
          fill="none"
          stroke="rgba(23, 64, 44, 0.12)"
          strokeWidth="1.2"
        />
        <path
          d="M-20 82 C 72 48, 150 116, 236 82 C 312 50, 362 98, 420 74"
          fill="none"
          stroke="rgba(23, 64, 44, 0.14)"
          strokeWidth="1.2"
        />
        <path
          d="M-20 124 C 84 96, 158 154, 246 122 C 324 94, 370 138, 420 116"
          fill="none"
          stroke="rgba(23, 64, 44, 0.11)"
          strokeWidth="1.2"
        />
        <path
          d="M-20 160 C 90 134, 174 176, 266 154 C 336 136, 376 168, 420 152"
          fill="none"
          stroke="rgba(23, 64, 44, 0.08)"
          strokeWidth="1.2"
        />
      </svg>

      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeCover!}
          alt={name}
          loading="lazy"
          className="lkdv-disc-media-img"
          onError={() => setCoverFailed(true)}
        />
      ) : tileUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tileUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="lkdv-disc-media-img lkdv-disc-media-map-tile"
          onError={() => setTileFailed(true)}
        />
      ) : null}

      {!showPhoto && (
        <span
          className="lkdv-disc-media-pin"
          aria-hidden="true"
          style={{
            left: `${tile ? tile.pinLeftPct : 50}%`,
            top: `${tile ? tile.pinTopPct : 50}%`,
            background: visual.bg,
            boxShadow: `0 0 0 4px rgba(251, 250, 246, 0.92), 0 6px 16px rgba(23, 43, 36, 0.28)`,
          }}
        >
          <span>{visual.emoji}</span>
        </span>
      )}

      <div className="lkdv-disc-media-scrim" aria-hidden="true" />

      {showCoordsPill && !showPhoto && Number.isFinite(lat) && Number.isFinite(lon) ? (
        <span className="lkdv-disc-media-coords">
          <MapPin size={10} aria-hidden="true" />
          {lat.toFixed(3)}, {lon.toFixed(3)}
        </span>
      ) : null}

      {children}
    </div>
  );
}
