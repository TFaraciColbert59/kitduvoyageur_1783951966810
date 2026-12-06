/**
 * LabMap — adaptateur MapLibre GL 6 ISOLÉ de la maquette (le produit garde UnifiedExplorerMap / CompasMapView).
 * Sépare : rendu (ce fichier) · données de démo (demoGeo.ts) · intégration future (docs/handoff/map-integration.md).
 *
 * Fonds :
 *  - `online`  : OpenFreeMap « liberty » (vectoriel, 0 €, sans clé) + relief Terrarium (AWS Open Data) — mêmes sources que le dépôt.
 *  - `fallback`: style LOCAL sans tuiles (fond uni + GeoJSON) utilisé si réseau coupé sans zone téléchargée ou tuiles en échec.
 * Jamais d'image raster en guise de carte. Attribution toujours visible (composant MapAttribution).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as maplibregl from 'maplibre-gl';
import { setWorkerUrl, type Map as MlMap, type StyleSpecification, type ErrorEvent as MlErrorEvent, type MapMouseEvent } from 'maplibre-gl';
import { Icon } from '../ds/Icon';
import { EVIDENCE } from '../ds/Badge';
import { toFeatureCollection, bboxOf, type DemoPoi, type DemoRoute, type LngLat } from './demoGeo';

setWorkerUrl(new URL('maplibre/maplibre-gl-worker.mjs', document.baseURI).href);

export type MapMode = 'topo' | 'alpine' | 'marine' | 'winter' | 'cycle' | 'singletrack' | 'indoor';
export interface MapArea { id: string; labelFr: string; kind: 'regulated' | 'avalanche' | 'airspace' | 'spot' | 'download'; ring: LngLat[] }

export interface LabMapProps {
  routes: DemoRoute[];
  pois?: DemoPoi[];
  areas?: MapArea[];
  mode?: MapMode;
  source: 'online' | 'fallback';
  selectedRouteId?: string | null;
  selectedSegmentId?: string | null;
  selectedPoiId?: string | null;
  visibleLayers?: Record<string, boolean>;
  user?: { coord: LngLat; accuracyM: number; heading?: number } | null;
  walkedIndex?: number;
  padding?: { top: number; bottom: number; left: number; right: number };
  reducedMotion?: boolean;
  interactive?: boolean;
  onSelectSegment?: (routeId: string, segmentId: string) => void;
  onSelectPoi?: (poiId: string) => void;
  onTileError?: () => void;
  onReady?: (map: MlMap) => void;
  testId?: string;
  ariaLabel: string;
  fitKey?: string;
}

const ONLINE_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const ATTRIBUTION_ONLINE = '© OpenFreeMap · © OpenMapTiles · © contributeurs OpenStreetMap · Relief : Terrain Tiles (AWS Open Data)';
export const ATTRIBUTION_FALLBACK = 'Fond de carte indisponible — tracés et POI de démonstration uniquement';

const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#EEF0E6' } }],
};

const MODE_TINT: Record<MapMode, { water?: string; land?: string }> = {
  topo: {}, alpine: { land: '#F1EFE8' }, marine: { water: '#9CCBE0', land: '#F4F1E6' }, winter: { land: '#F5F7F8' }, cycle: {}, singletrack: {}, indoor: {},
};

function addOverlays(map: MlMap) {
  if (map.getSource('lab-routes')) return;
  map.addSource('lab-routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('lab-walked', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('lab-areas', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  // Hachures (zones réglementées) : motif généré, jamais couleur seule.
  const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(133,38,30,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 12); g.lineTo(12, 0); g.stroke();
  if (!map.hasImage('hatch')) map.addImage('hatch', g.getImageData(0, 0, 12, 12));
  map.addLayer({ id: 'lab-area-fill', type: 'fill', source: 'lab-areas', filter: ['!=', ['get', 'kind'], 'spot'], paint: { 'fill-pattern': 'hatch', 'fill-opacity': 0.9 } });
  map.addLayer({ id: 'lab-area-spot', type: 'fill', source: 'lab-areas', filter: ['==', ['get', 'kind'], 'spot'], paint: { 'fill-color': '#226148', 'fill-opacity': 0.14 } });
  map.addLayer({ id: 'lab-area-line', type: 'line', source: 'lab-areas', paint: { 'line-color': ['match', ['get', 'kind'], 'spot', '#226148', 'download', '#2C4C5E', '#85261E'], 'line-width': 1.6, 'line-dasharray': [3, 2] } });
  map.addLayer({ id: 'lab-route-casing', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'main'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 5, 15, 9] } });
  map.addLayer({ id: 'lab-route-variant', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'variant'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#5B7F55', 'line-width': 3.5, 'line-dasharray': [2, 1.5] } });
  map.addLayer({ id: 'lab-route-fallback', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'fallback'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#8F671E', 'line-width': 3, 'line-dasharray': [0.6, 1.6] } });
  map.addLayer({ id: 'lab-route-main', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'main'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#226148', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 3, 15, 5.5] } });
  map.addLayer({ id: 'lab-walked', type: 'line', source: 'lab-walked', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#8C9790', 'line-width': 5 } });
  map.addLayer({ id: 'lab-route-selected-halo', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'selected'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 12 } });
  map.addLayer({ id: 'lab-route-selected', type: 'line', source: 'lab-routes', filter: ['==', ['get', 'kind'], 'selected'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#C2702E', 'line-width': 7 } });
}

function tint(map: MlMap, mode: MapMode) {
  const t = MODE_TINT[mode];
  for (const l of map.getStyle().layers ?? []) {
    try {
      if (t.water && l.type === 'fill' && /water/.test(l.id)) map.setPaintProperty(l.id, 'fill-color', t.water);
      if (t.land && l.type === 'background') map.setPaintProperty(l.id, 'background-color', t.land);
    } catch { /* couche sans propriété : ignorée */ }
  }
}

export function LabMap(props: LabMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<{ m: maplibregl.Marker; root: Root }[]>([]);
  const userMarker = useRef<{ m: maplibregl.Marker; root: Root } | null>(null);
  const [loaded, setLoaded] = useState(0);
  const propsRef = useRef(props); propsRef.current = props;

  const allCoords = useMemo(() => {
    const c: LngLat[] = props.routes.flatMap((r) => r.coords.map(([a, b]) => [a, b] as LngLat));
    (props.areas ?? []).forEach((a) => c.push(...a.ring));
    (props.pois ?? []).forEach((p) => c.push(p.coord));
    return c;
  }, [props.routes, props.areas, props.pois]);

  // Création / changement de fond
  useEffect(() => {
    if (!el.current) return;
    const style = props.source === 'online' ? ONLINE_STYLE : FALLBACK_STYLE;
    const b = allCoords.length ? bboxOf(allCoords) : null;
    const map = new maplibregl.Map({
      container: el.current, style, attributionControl: false, interactive: props.interactive !== false,
      bounds: b ?? undefined, fitBoundsOptions: { padding: props.padding ?? 40 }, center: b ? undefined : [6.75, 45.39], zoom: b ? undefined : 11,
      maxPitch: 60, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false, fadeDuration: props.reducedMotion ? 0 : 200,
    });
    map.touchZoomRotate.disableRotation();
    mapRef.current = map;
    let errorCount = 0;
    map.on('error', (e: MlErrorEvent) => {
      // Tuiles en échec : on bascule une seule fois sur le fond local, sans casser tracé ni POI.
      if (props.source === 'online' && /tile|source|style|Failed to fetch/i.test(String((e as any)?.error?.message ?? e))) {
        errorCount++; if (errorCount === 3) propsRef.current.onTileError?.();
      }
    });
    map.on('load', () => {
      if (props.source === 'online') {
        try {
          map.addSource('lab-dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, encoding: 'terrarium', maxzoom: 13 });
          const firstSymbol = map.getStyle().layers?.find((l: { type: string; id: string }) => l.type === 'symbol')?.id;
          map.addLayer({ id: 'lab-hillshade', type: 'hillshade', source: 'lab-dem', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#56665D', 'hillshade-highlight-color': '#FFFFFF' } }, firstSymbol);
        } catch { /* relief facultatif */ }
        tint(map, props.mode ?? 'topo');
      }
      addOverlays(map);
      setLoaded((n) => n + 1);
      propsRef.current.onReady?.(map);
    });
    map.on('click', (e: MapMouseEvent) => {
      const p = propsRef.current; if (!p.onSelectSegment) return;
      // Sélection de tronçon : point de tracé le plus proche (tolérance 24 px)
      let best: { r: DemoRoute; i: number; d: number } | null = null;
      for (const r of p.routes) r.coords.forEach(([x, y], i) => {
        const pt = map.project([x, y]); const d = Math.hypot(pt.x - e.point.x, pt.y - e.point.y);
        if (!best || d < best.d) best = { r, i, d };
      });
      const hit = best as { r: DemoRoute; i: number; d: number } | null;
      if (hit && hit.d < 24) { const seg = hit.r.segments.find((s) => hit.i >= s.from && hit.i <= s.to); if (seg) p.onSelectSegment(hit.r.id, seg.id); }
    });
    return () => { markers.current.forEach(({ m, root }) => { m.remove(); setTimeout(() => root.unmount()); }); markers.current = []; userMarker.current?.m.remove(); userMarker.current = null; map.remove(); mapRef.current = null; };
  }, [props.source]); // eslint-disable-line react-hooks/exhaustive-deps

  // Données : tracés, sélection, zones
  useEffect(() => {
    const map = mapRef.current; if (!map || !loaded) return;
    const vis = props.routes;
    (map.getSource('lab-routes') as maplibregl.GeoJSONSource)?.setData(toFeatureCollection(vis, props.selectedSegmentId) as any);
    (map.getSource('lab-areas') as maplibregl.GeoJSONSource)?.setData({ type: 'FeatureCollection', features: (props.areas ?? []).map((a) => ({ type: 'Feature', properties: { id: a.id, kind: a.kind, label: a.labelFr }, geometry: { type: 'Polygon', coordinates: [a.ring] } })) } as any);
    const main = props.routes.find((r) => r.kind === 'main');
    const walked = main && props.walkedIndex ? main.coords.slice(0, props.walkedIndex + 1).map(([a, b]) => [a, b]) : [];
    (map.getSource('lab-walked') as maplibregl.GeoJSONSource)?.setData({ type: 'FeatureCollection', features: walked.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: walked } }] : [] } as any);
  }, [loaded, props.routes, props.areas, props.selectedSegmentId, props.selectedRouteId, props.walkedIndex]);

  // Recadrage
  useEffect(() => {
    const map = mapRef.current; if (!map || !loaded || !allCoords.length) return;
    map.fitBounds(bboxOf(allCoords), { padding: props.padding ?? 40, duration: props.reducedMotion ? 0 : 600, maxZoom: 15.5 });
  }, [loaded, props.fitKey, props.padding?.bottom]); // eslint-disable-line react-hooks/exhaustive-deps

  // POI (marqueurs HTML accessibles : boutons avec libellé)
  useEffect(() => {
    const map = mapRef.current; if (!map || !loaded) return;
    markers.current.forEach(({ m, root }) => { m.remove(); setTimeout(() => root.unmount()); });
    markers.current = [];
    for (const p of props.pois ?? []) {
      if (props.visibleLayers && props.visibleLayers[p.layerKey] === false) continue;
      const node = document.createElement('div');
      const root = createRoot(node);
      const sel = p.id === props.selectedPoiId;
      const ev = EVIDENCE[p.evidence];
      root.render(
        <button type="button" className="lab-poi" data-selected={sel} aria-label={`${p.labelFr} — ${ev.labelFr}`} data-testid={`poi-${p.id}`} onClick={(e) => { e.stopPropagation(); propsRef.current.onSelectPoi?.(p.id); }}>
          <Icon name={p.icon} size={16} />
          {p.evidence === 'unknown' || p.evidence === 'unconfirmed' ? <span className="lab-poi-q" aria-hidden>?</span> : null}
        </button>,
      );
      markers.current.push({ m: new maplibregl.Marker({ element: node }).setLngLat(p.coord).addTo(map), root });
    }
  }, [loaded, props.pois, props.selectedPoiId, props.visibleLayers]);

  // Position utilisateur
  useEffect(() => {
    const map = mapRef.current; if (!map || !loaded) return;
    if (!props.user) { userMarker.current?.m.remove(); userMarker.current = null; return; }
    if (!userMarker.current) {
      const node = document.createElement('div'); const root = createRoot(node);
      userMarker.current = { m: new maplibregl.Marker({ element: node }).setLngLat(props.user.coord).addTo(map), root };
    }
    const weak = props.user.accuracyM > 50;
    userMarker.current.root.render(<div className="lab-me" data-weak={weak} role="img" aria-label={`Votre position (précision ${props.user.accuracyM} m)`} data-testid="user-position"><i /></div>);
    userMarker.current.m.setLngLat(props.user.coord);
  }, [loaded, props.user?.coord[0], props.user?.coord[1], props.user?.accuracyM]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="lab-map" role="application" aria-label={props.ariaLabel} data-testid={props.testId ?? 'lab-map'} data-map-source={props.source} data-loaded={loaded > 0} />;
}

export function MapAttribution({ source, style }: { source: 'online' | 'fallback'; style?: React.CSSProperties }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" className="lab-attrib" onClick={() => setOpen(!open)} aria-expanded={open} style={style} data-testid="map-attribution">
      <Icon name="info" size={12} /> {open || source === 'fallback' ? (source === 'online' ? ATTRIBUTION_ONLINE : ATTRIBUTION_FALLBACK) : '© OSM · OpenFreeMap'}
    </button>
  );
}
