'use client';

import { Component, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import HubRouteMap, { type HubRoutePoint } from '../components/mobile/HubRouteMap';
import { maplibreTokens } from '@/design/tokens.generated';
import type { CockpitData, CockpitStep } from './model';
import { hubSectionHref } from '../registry/hubSectionRegistry';
import styles from './cockpit.module.css';

const EMPTY_ROUTE: [number, number][] = [];
const MAP_LOAD_TIMEOUT_MS = 5_000;

class HubMapErrorBoundary extends Component<
  { children: ReactNode; onError: () => void; resetKey: number },
  { hasError: boolean; lastResetKey: number }
> {
  state = { hasError: false, lastResetKey: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  static getDerivedStateFromProps(
    props: { resetKey: number },
    state: { hasError: boolean; lastResetKey: number },
  ) {
    if (props.resetKey !== state.lastResetKey) {
      return { hasError: false, lastResetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function StaticRoutePreview({
  segments,
  points,
}: {
  segments: [number, number][][];
  points: HubRoutePoint[];
}) {
  const allCoords = useMemo(() => {
    const coords: Array<[number, number]> = [];
    for (const seg of segments) {
      for (const [lat, lon] of seg) coords.push([lat, lon]);
    }
    for (const pt of points) coords.push([pt.lat, pt.lon]);
    return coords;
  }, [segments, points]);

  if (allCoords.length === 0) return null;

  const lats = allCoords.map((c) => c[0]);
  const lons = allCoords.map((c) => c[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const spanLat = Math.max(0.01, maxLat - minLat);
  const spanLon = Math.max(0.01, maxLon - minLon);

  const project = ([lat, lon]: [number, number]): [number, number] => [
    16 + ((lon - minLon) / spanLon) * 208,
    96 - ((lat - minLat) / spanLat) * 76,
  ];

  return (
    <svg
      viewBox="0 0 240 112"
      aria-label="Aperçu statique du tracé"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #F0F5EE 0%, #EBF2EC 100%)',
      }}
    >
      {segments.map((seg, i) => {
        if (seg.length < 2) return null;
        const pts = seg.map(project).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
        return (
          <polyline
            key={i}
            points={pts}
            fill="none"
            stroke="#17402C"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {points.map((pt, i) => {
        const [cx, cy] = project([pt.lat, pt.lon]);
        return (
          <circle
            key={pt.id ?? i}
            cx={cx}
            cy={cy}
            r="4.5"
            fill="#226148"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

export function HubCockpitMap({ data, onStep, fixture }: {
  data: CockpitData;
  onStep?: (step: CockpitStep) => void;
  fixture?: boolean;
}) {
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [attempt, setAttempt] = useState(0);
  const segments = useMemo(() => data.route.map((line) =>
    line.map(([lng, lat]): [number, number] => [lat, lng])), [data.route]);
  const points = useMemo(() => data.steps.flatMap((step): HubRoutePoint[] => step.coordinate ? [{
    id: step.id, stepId: step.id, label: step.title, lat: step.coordinate[1],
    lon: step.coordinate[0], color: maplibreTokens.routeTrackActive,
  }] : []), [data.steps]);
  const hasGeometry = points.length > 0 || segments.some((segment) => segment.length >= 2);

  useEffect(() => {
    if (!hasGeometry || state !== 'loading') return;
    const watchdog = setTimeout(() => {
      setState((prev) => (prev === 'loading' ? 'unavailable' : prev));
    }, MAP_LOAD_TIMEOUT_MS);
    return () => clearTimeout(watchdog);
  }, [hasGeometry, state, attempt]);

  return (
    <div className={onStep ? styles.largeMap : styles.map} data-cv2-nodrag={onStep ? true : undefined}>
      {hasGeometry ? <>
        {state === 'unavailable' && <StaticRoutePreview segments={segments} points={points} />}
        <HubMapErrorBoundary resetKey={attempt} onError={() => setState('unavailable')}>
          <HubRouteMap
            key={attempt}
            routeCoords={EMPTY_ROUTE}
            routeSegments={segments}
            points={points}
            interactive={Boolean(onStep)}
            onBasemapState={setState}
            onPointSelect={(point) => {
              const step = data.steps.find((item) => item.id === point.stepId);
              if (step) onStep?.(step);
            }}
          />
        </HubMapErrorBoundary>
        {state !== 'ready' && <div className={styles.mapStatus} role="status">
          {state === 'loading' ? 'Chargement de la carte' : 'Fond cartographique indisponible'}
          {state === 'unavailable' && onStep && <button type="button" className="lkdv-cv2-chip" onClick={(event) => {
            event.stopPropagation();
            setState('loading');
            setAttempt((value) => value + 1);
          }}>Réessayer</button>}
        </div>}
      </> : <div className={styles.mapStatus}>
        Aucun repère géolocalisé
        {onStep && !fixture && <Link className="lkdv-cv2-chip" href={hubSectionHref({ nature: 'sortie', slug: data.key || 'voyage' }, 'itinerary')}>Ouvrir l’itinéraire</Link>}
      </div>}
    </div>
  );
}
