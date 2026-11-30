'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Mountain } from 'lucide-react';
import type { ElevationProfileStats, RouteNearbyPoi } from './plannerGeometry';
import { haptic } from '../../state/haptics';

export interface PlannerElevationChartProps {
  stats: ElevationProfileStats | null;
  loading: boolean;
  hasRoute: boolean;
  nearbyPois?: RouteNearbyPoi[];
  onFocusCoords?: (coords: [number, number], zoom?: number) => void;
}

export function PlannerElevationChart({
  stats,
  loading,
  hasRoute,
  nearbyPois = [],
  onFocusCoords,
}: PlannerElevationChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const geometry = useMemo(() => {
    if (!stats || stats.points.length < 2) return null;
    const width = 320;
    const height = 112;
    const padTop = 14;
    const padBottom = 14;
    const usableH = height - padTop - padBottom;
    const totalDist = Math.max(0.05, stats.totalDistKm);
    const minM = stats.minM;
    const spanM = Math.max(20, stats.maxM - stats.minM);

    const coords = stats.points.map((pt) => {
      const x = (pt.distKm / totalDist) * width;
      const y = padTop + usableH - ((pt.elevationM - minM) / spanM) * usableH;
      return { x, y, pt };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

    const poiMarkers = nearbyPois.slice(0, 6).map((poi) => {
      const ratio = Math.max(0, Math.min(1, poi.distAlongKm / totalDist));
      const nearestIdx = Math.min(
        coords.length - 1,
        Math.max(0, Math.round(ratio * (coords.length - 1))),
      );
      const anchor = coords[nearestIdx];
      return {
        id: poi.id,
        name: poi.name,
        kind: poi.kind,
        lon: poi.lon,
        lat: poi.lat,
        x: anchor.x,
        y: anchor.y,
        idx: nearestIdx,
      };
    });

    return { width, height, coords, linePath, areaPath, poiMarkers };
  }, [nearbyPois, stats]);

  const pickIndexFromClientX = useCallback(
    (clientX: number, focusMap: boolean) => {
      if (!svgRef.current || !geometry) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const idx = Math.round(ratio * (geometry.coords.length - 1));
      setActiveIdx(idx);
      if (focusMap) {
        const pt = geometry.coords[idx]?.pt;
        if (pt) onFocusCoords?.([pt.lon, pt.lat], 13.5);
      }
    },
    [geometry, onFocusCoords],
  );

  if (!hasRoute) {
    return (
      <div className="xp20-rp-ele-empty" role="status">
        <Mountain size={18} aria-hidden="true" />
        <span>Posez au moins 2 étapes sur la carte pour révéler le profil altimétrique.</span>
      </div>
    );
  }

  if (loading && !stats) {
    return (
      <div className="xp20-rp-ele-skeleton" aria-busy="true" aria-label="Chargement du profil altimétrique">
        <span className="xp20-rp-shimmer" />
      </div>
    );
  }

  if (!stats || !geometry) {
    return (
      <div className="xp20-rp-ele-empty" role="status">
        <Mountain size={18} aria-hidden="true" />
        <span>Relief momentanément indisponible sur ce secteur.</span>
      </div>
    );
  }

  const activePoint = activeIdx != null ? geometry.coords[activeIdx] : null;

  return (
    <div className="xp20-rp-ele-wrap">
      <div className="xp20-rp-ele-meta">
        <span className="xp20-rp-ele-badge">{stats.difficulty}</span>
        {activePoint ? (
          <span className="xp20-rp-ele-scrub">
            km {activePoint.pt.distKm.toFixed(1)} · {activePoint.pt.elevationM} m ·{' '}
            {activePoint.pt.gradePct > 0 ? `+${activePoint.pt.gradePct}%` : `${activePoint.pt.gradePct}%`}
          </span>
        ) : (
          <span className="xp20-rp-ele-range">
            {stats.minM} m → {stats.maxM} m · Glissez pour explorer
          </span>
        )}
      </div>

      <svg
        ref={svgRef}
        className="xp20-rp-ele-svg is-interactive"
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Profil altimétrique interactif : ${stats.gainM} m D+, ${stats.lossM} m D-, altitude entre ${stats.minM} et ${stats.maxM} m`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          haptic('tab');
          pickIndexFromClientX(e.clientX, true);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            pickIndexFromClientX(e.clientX, false);
          }
        }}
        onPointerUp={(e) => {
          pickIndexFromClientX(e.clientX, true);
        }}
      >
        <defs>
          <linearGradient id="xp20RpEleFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--tint, #17402c)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--tint, #17402c)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <line
          x1={0}
          y1={geometry.height - 14}
          x2={geometry.width}
          y2={geometry.height - 14}
          className="xp20-rp-ele-grid"
        />
        <line
          x1={0}
          y1={Math.round(geometry.height * 0.5)}
          x2={geometry.width}
          y2={Math.round(geometry.height * 0.5)}
          className="xp20-rp-ele-grid"
        />

        <path d={geometry.areaPath} fill="url(#xp20RpEleFill)" />
        <path d={geometry.linePath} fill="none" className="xp20-rp-ele-line" />

        {activePoint ? (
          <>
            <line
              x1={activePoint.x}
              y1={6}
              x2={activePoint.x}
              y2={geometry.height - 10}
              className="xp20-rp-ele-cursor"
            />
            <circle cx={activePoint.x} cy={activePoint.y} r={5} className="xp20-rp-ele-cursor-dot" />
          </>
        ) : null}

        {geometry.poiMarkers.map((m) => (
          <circle
            key={m.id}
            cx={m.x}
            cy={m.y}
            r={4.2}
            className="xp20-rp-ele-dot"
            onClick={(e) => {
              e.stopPropagation();
              haptic('pin');
              setActiveIdx(m.idx);
              onFocusCoords?.([m.lon, m.lat], 14);
            }}
          >
            <title>{m.name}</title>
          </circle>
        ))}
      </svg>

      <div className="xp20-rp-ele-axis" aria-hidden="true">
        <span>0 km</span>
        <span>{(stats.totalDistKm / 2).toFixed(1)} km</span>
        <span>{stats.totalDistKm.toFixed(1)} km</span>
      </div>
    </div>
  );
}
