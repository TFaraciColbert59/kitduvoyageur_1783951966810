/**
 * Géométries GeoJSON de DÉMONSTRATION (déterministes, aucune requête réseau).
 * Toute Feature porte `properties.demo = true` et un avertissement. Jamais présentées comme praticables.
 * Le moteur de routage réel reste celui du dépôt (Valhalla / lkdv-route-core) : voir docs/handoff/map-integration.md.
 */
export type LngLat = [number, number];
export type LngLatAlt = [number, number, number];

export interface DemoPoi {
  id: string;
  kind: string;
  labelFr: string;
  icon: string;
  layerKey: string;
  coord: LngLat;
  /** Niveau de preuve affiché : jamais « confirmé » sans source datée. */
  evidence: 'confirmed' | 'observed' | 'recommended' | 'unconfirmed' | 'unknown' | 'blocked';
  noteFr?: string;
  sourceFr?: string;
  updatedFr?: string;
}

export interface DemoSegment { id: string; labelFr: string; from: number; to: number; surfaceFr: string; gradePct: number }

export interface DemoRoute {
  id: string;
  nameFr: string;
  kind: 'main' | 'variant' | 'fallback';
  coords: LngLatAlt[];
  distanceKm: number;
  gainM: number;
  lossM: number;
  durationMin: number;
  segments: DemoSegment[];
  evidence: DemoPoi['evidence'];
  noteFr: string;
}

/* ---------- Utilitaires ---------- */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function haversineKm(a: LngLat, b: LngLat) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toR, dLng = (b[0] - a[0]) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * toR) * Math.cos(b[1] * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
const kmToDeg = (km: number, lat: number): LngLat => [km / (111.32 * Math.cos((lat * Math.PI) / 180)), km / 110.57];

function densify(points: LngLatAlt[], n = 6): LngLatAlt[] {
  const out: LngLatAlt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    for (let k = 0; k < n; k++) {
      const t = k / n; const e = t * t * (3 - 2 * t);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.round(a[2] + (b[2] - a[2]) * e)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export function stats(coords: LngLatAlt[]) {
  let d = 0, gain = 0, loss = 0;
  for (let i = 1; i < coords.length; i++) {
    d += haversineKm([coords[i - 1][0], coords[i - 1][1]], [coords[i][0], coords[i][1]]);
    const dz = coords[i][2] - coords[i - 1][2];
    if (dz > 0) gain += dz; else loss -= dz;
  }
  return { distanceKm: Math.round(d * 10) / 10, gainM: Math.round(gain), lossM: Math.round(loss) };
}
/** Durée de démo : règle de Munter simplifiée (randonnée) — paramétrable par vitesse de famille. */
export function demoDuration(distanceKm: number, gainM: number, kmh = 4, vamMh = 400) {
  return Math.round((distanceKm / kmh + gainM / vamMh) * 60);
}

/* ---------- Tracés héros (tranche intégrée : Vanoise) ---------- */
import VANOISE from './vanoise.osm.json';
/** Tracés RÉELS (sentiers OpenStreetMap via OpenFreeMap, altitudes Terrarium) — voir vanoise.osm.json › $source. */
const PRALOGNAN_MAIN = VANOISE.col as LngLatAlt[];
const PRALOGNAN_LAC = VANOISE.lac as LngLatAlt[];
const PRALOGNAN_BOCHOR = VANOISE.bochor as LngLatAlt[];
const PRALOGNAN_GLIERE = VANOISE.gliere as LngLatAlt[];
const P = VANOISE.pois as unknown as Record<string, [number, number, number]>;
const ll = (k: string): LngLat => [P[k][0], P[k][1]];

function makeRoute(id: string, nameFr: string, kind: DemoRoute['kind'], raw: LngLatAlt[], evidence: DemoPoi['evidence'], noteFr: string, kmh = 3.6, vam = 380, dense = false): DemoRoute {
  const coords = dense ? densify(raw, 5) : raw.slice();
  const s = stats(coords);
  const n = coords.length;
  const cut = [0, Math.round(n * 0.3), Math.round(n * 0.55), Math.round(n * 0.8), n - 1];
  const surfaces = ['Chemin large', 'Sentier forestier', 'Sentier caillouteux', 'Pierrier balisé'];
  const segments: DemoSegment[] = cut.slice(0, -1).map((from, i) => {
    const to = cut[i + 1];
    const seg = stats(coords.slice(from, to + 1));
    const d = Math.max(seg.distanceKm, 0.1);
    return { id: `${id}-s${i + 1}`, labelFr: `Tronçon ${i + 1}`, from, to, surfaceFr: surfaces[i % surfaces.length], gradePct: Math.round(((coords[to][2] - coords[from][2]) / (d * 1000)) * 100) };
  });
  return { id, nameFr, kind, coords, ...s, durationMin: demoDuration(s.distanceKm, s.gainM, kmh, vam), segments, evidence, noteFr };
}

export const HERO_ROUTES: DemoRoute[] = [
  makeRoute('vanoise-lac', 'Lac des Vaches', 'main', PRALOGNAN_LAC, 'observed', 'Depuis le parking des Fontanettes. Sentier très fréquenté, passage sur dalles au bord du lac. Tracé OSM, non vérifié sur le terrain.', 3.4, 360),
  makeRoute('vanoise-col', 'Refuge du Col de la Vanoise par Les Barmettes', 'main', PRALOGNAN_MAIN, 'observed', 'Sentier très fréquenté en été. Tracé OSM, non vérifié sur le terrain.'),
  makeRoute('vanoise-bochor', 'Variante par le Mont Bochor (téléphérique)', 'variant', PRALOGNAN_BOCHOR, 'unconfirmed', 'Horaires du téléphérique non confirmés pour la date choisie.'),
  makeRoute('vanoise-gliere', 'Passage par le Col de la Glière (3 159 m)', 'fallback', PRALOGNAN_GLIERE, 'unknown', 'Hors sentier balisé, glacier et névés possibles, aucune observation récente : aucun repli confirmé par ce col.', 2, 250, true),
];

export const HERO_POIS: DemoPoi[] = [
  { id: 'p-fontanettes', kind: 'parking', labelFr: 'Parking des Fontanettes', icon: 'square-parking', layerKey: 'routes', coord: ll('fontanettes'), evidence: 'observed', noteFr: 'Souvent complet avant 9 h (signalements membres).', updatedFr: 'Signalé il y a 3 j' },
  { id: 'p-barmettes', kind: 'refuge', labelFr: 'Refuge des Barmettes', icon: 'house', layerKey: 'refuges', coord: ll('barmettes'), evidence: 'unconfirmed', noteFr: 'Ouverture saisonnière non confirmée pour vos dates.', updatedFr: 'Info du 2 juin' },
  { id: 'p-source', kind: 'water', labelFr: 'Source (eau à traiter)', icon: 'droplet', layerKey: 'water', coord: ll('source'), evidence: 'observed', noteFr: 'Débit faible fin d’été. Traiter l’eau.', updatedFr: 'Observé il y a 9 j' },
  { id: 'p-lac-vaches', kind: 'summit', labelFr: 'Lac des Vaches (passage sur dalles)', icon: 'waves', layerKey: 'summits', coord: ll('lac'), evidence: 'recommended', noteFr: 'Passage glissant par temps humide.' },
  { id: 'p-refuge-col', kind: 'refuge', labelFr: 'Refuge du Col de la Vanoise — 2 511 m', icon: 'house', layerKey: 'refuges', coord: ll('refuge'), evidence: 'confirmed', noteFr: 'Gardé. Réservation requise.', sourceFr: 'Démo — source gardien', updatedFr: 'Mis à jour le 3 juillet (démo)' },
  { id: 'p-gliere', kind: 'danger', labelFr: 'Col de la Glière — névé / glacier possible', icon: 'triangle-alert', layerKey: 'dangers', coord: ll('gliere'), evidence: 'unknown', noteFr: 'Aucune observation récente. Ne pas compter sur ce passage.' },
  { id: 'p-secours', kind: 'rescue', labelFr: 'Secours en montagne — 112', icon: 'cross', layerKey: 'rescue', coord: ll('village'), evidence: 'confirmed', sourceFr: 'Numéro d’urgence européen' },
];

/* ---------- Géométries génériques par activité (profils) ---------- */
export interface ProfileLike {
  id: string;
  scale: { geometry: string; spreadKm: number };
  terrain: { mapMode: string };
  demo: { center: LngLat; baseAltM: number; placeFr: string };
  poi: { kinds: { kind: string; labelFr: string; icon: string; layerKey: string }[] };
}

export interface ActivityDemoGeo {
  routes: DemoRoute[];
  pois: DemoPoi[];
  areas: { id: string; labelFr: string; kind: 'regulated' | 'avalanche' | 'airspace' | 'spot'; ring: LngLat[] }[];
  center: LngLat;
}

const ALT_SHAPE: Record<string, (t: number, base: number, rnd: () => number) => number> = {
  alpine: (t, b) => b + 1100 * Math.sin(Math.min(t, 1) * Math.PI * 0.62),
  winter: (t, b) => b + 900 * (1 - t),
  marine: () => 0,
  topo: (t, b, r) => b + 380 * Math.sin(t * Math.PI) + r() * 25,
  cycle: (t, b) => b + 760 * Math.sin(t * Math.PI),
  singletrack: (t, b) => b + 420 * Math.sin(t * Math.PI * 1.3),
  indoor: (_t, b) => b,
};

export function activityGeo(p: ProfileLike): ActivityDemoGeo {
  const rnd = mulberry32(hash(p.id));
  const [cx, cy] = p.demo.center;
  const deg = kmToDeg(p.scale.spreadKm, cy);
  const mode = p.terrain.mapMode;
  const alt = ALT_SHAPE[mode] ?? ALT_SHAPE.topo;
  const geom = p.scale.geometry;
  const routes: DemoRoute[] = [];
  const areas: ActivityDemoGeo['areas'] = [];
  const kmh = mode === 'cycle' ? 22 : mode === 'marine' ? 6 : mode === 'winter' ? 18 : mode === 'alpine' ? 2.6 : 4;

  const build = (id: string, nameFr: string, kind: DemoRoute['kind'], pts: LngLatAlt[], evidence: DemoPoi['evidence'], noteFr: string) => {
    const s = stats(pts);
    const n = pts.length;
    const cuts = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1];
    routes.push({
      id, nameFr, kind, coords: pts, ...s, durationMin: demoDuration(s.distanceKm, mode === 'marine' ? 0 : s.gainM, kmh, 500), evidence, noteFr,
      segments: cuts.slice(0, -1).map((from, i) => ({ id: `${id}-s${i + 1}`, labelFr: `Tronçon ${i + 1}`, from, to: cuts[i + 1], surfaceFr: mode === 'marine' ? 'Eau abritée' : mode === 'winter' ? 'Piste damée' : i === 1 ? 'Sentier' : 'Chemin', gradePct: Math.round(((pts[cuts[i + 1]][2] - pts[from][2]) / Math.max(1, stats(pts.slice(from, cuts[i + 1] + 1)).distanceKm * 1000)) * 100) })),
    });
  };

  if (geom === 'line' || geom === 'stages') {
    const n = geom === 'stages' ? 48 : 36;
    let ang = rnd() * Math.PI * 2; let x = cx - deg[0] * 0.8, y = cy - deg[1] * 0.4;
    const pts: LngLatAlt[] = [];
    for (let i = 0; i < n; i++) {
      ang += (rnd() - 0.5) * 0.7;
      x += Math.cos(ang) * deg[0] * (1.8 / n) + deg[0] * (1.4 / n);
      y += Math.sin(ang) * deg[1] * (1.6 / n);
      pts.push([x, y, Math.round(alt(i / (n - 1), p.demo.baseAltM, rnd))]);
    }
    build(`${p.id}-main`, `Itinéraire démo — ${p.demo.placeFr}`, 'main', pts, 'observed', 'Tracé indicatif généré, non vérifié.');
    const vpts = pts.slice(0, Math.floor(n * 0.6)).map(([a, b, c], i) => [a + Math.sin(i / 3) * deg[0] * 0.05, b + deg[1] * 0.08 * Math.sin((i / n) * Math.PI), c] as LngLatAlt);
    build(`${p.id}-variant`, 'Variante courte (démo)', 'variant', vpts, 'unconfirmed', 'Variante non vérifiée.');
  } else if (geom === 'loop') {
    const n = 40, pts: LngLatAlt[] = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2; const r = 0.75 + rnd() * 0.12;
      pts.push([cx + Math.cos(t) * deg[0] * r * 0.6, cy + Math.sin(t) * deg[1] * r * 0.45, Math.round(alt(i / n, p.demo.baseAltM, rnd))]);
    }
    pts[n] = [pts[0][0], pts[0][1], pts[0][2]];
    build(`${p.id}-main`, `Boucle démo — ${p.demo.placeFr}`, 'main', pts, 'observed', 'Boucle indicative générée, non vérifiée.');
  } else if (geom === 'laps') {
    // Piste de 400 m : deux virages de rayon 36,8 m + lignes droites de 84,39 m (couloir 1).
    const pts: LngLatAlt[] = []; const r = 36.8 / 1000, straight = 84.39 / 1000;
    const k = kmToDeg(1, cy);
    for (let i = 0; i <= 64; i++) {
      const u = i / 64; let x: number, y: number;
      if (u < 0.25) { const a = -Math.PI / 2 + u * 4 * Math.PI; x = straight / 2 + Math.cos(a) * r; y = Math.sin(a) * r; }
      else if (u < 0.5) { const v = (u - 0.25) * 4; x = straight / 2 - v * straight; y = r; }
      else if (u < 0.75) { const a = Math.PI / 2 + (u - 0.5) * 4 * Math.PI; x = -straight / 2 + Math.cos(a) * r; y = Math.sin(a) * r; }
      else { const v = (u - 0.75) * 4; x = -straight / 2 + v * straight; y = -r; }
      pts.push([cx + x * k[0], cy + y * k[1], p.demo.baseAltM]);
    }
    build(`${p.id}-main`, 'Piste 400 m — couloir 1', 'main', pts, 'confirmed', 'Géométrie normalisée (piste standard).');
  } else if (geom === 'spot') {
    const ring: LngLat[] = [];
    for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI * 2; ring.push([cx + Math.cos(t) * deg[0] * 0.35 * (0.85 + rnd() * 0.3), cy + Math.sin(t) * deg[1] * 0.3 * (0.85 + rnd() * 0.3)]); }
    ring[24] = ring[0];
    areas.push({ id: `${p.id}-spot`, labelFr: 'Zone d’activité (démo)', kind: 'spot', ring });
  }

  if (mode === 'marine' || mode === 'winter' || p.poi.kinds.some((k) => k.layerKey === 'airspace')) {
    const ring: LngLat[] = []; const ox = cx + deg[0] * 0.55, oy = cy + deg[1] * 0.35;
    for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI * 2; ring.push([ox + Math.cos(t) * deg[0] * 0.25, oy + Math.sin(t) * deg[1] * 0.2]); }
    ring[16] = ring[0];
    areas.push({ id: `${p.id}-zone`, labelFr: mode === 'marine' ? 'Zone réglementée (démo)' : mode === 'winter' ? 'Pentes > 30° (démo)' : 'Espace aérien restreint (démo)', kind: mode === 'marine' ? 'regulated' : mode === 'winter' ? 'avalanche' : 'airspace', ring });
  }

  const main = routes[0];
  const evidences: DemoPoi['evidence'][] = ['observed', 'unconfirmed', 'confirmed', 'recommended', 'unknown'];
  const pois: DemoPoi[] = p.poi.kinds.slice(0, 6).map((k, i) => {
    const base: LngLat = main ? [main.coords[Math.floor(((i + 1) / 7) * (main.coords.length - 1))][0], main.coords[Math.floor(((i + 1) / 7) * (main.coords.length - 1))][1]] : [cx + (rnd() - 0.5) * deg[0] * 0.5, cy + (rnd() - 0.5) * deg[1] * 0.5];
    const ev = evidences[i % evidences.length];
    return { id: `${p.id}-poi-${i}`, kind: k.kind, labelFr: `${k.labelFr} (démo)`, icon: k.icon, layerKey: k.layerKey, coord: [base[0] + deg[0] * 0.03, base[1] + deg[1] * 0.03], evidence: ev, updatedFr: ev === 'confirmed' ? 'Source démo datée du 1er juillet' : ev === 'observed' ? 'Observé il y a 4 j' : undefined };
  });
  return { routes, pois, areas, center: [cx, cy] };
}

export function toFeatureCollection(routes: DemoRoute[], selectedSegment?: string | null) {
  return {
    type: 'FeatureCollection' as const,
    features: routes.flatMap((r) => [
      { type: 'Feature' as const, properties: { id: r.id, kind: r.kind, demo: true, evidence: r.evidence }, geometry: { type: 'LineString' as const, coordinates: r.coords.map(([a, b]) => [a, b]) } },
      ...r.segments.filter((s) => s.id === selectedSegment).map((s) => ({ type: 'Feature' as const, properties: { id: s.id, kind: 'selected', demo: true }, geometry: { type: 'LineString' as const, coordinates: r.coords.slice(s.from, s.to + 1).map(([a, b]) => [a, b]) } })),
    ]),
  };
}

export function bboxOf(coords: LngLat[]): [LngLat, LngLat] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of coords) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  return [[minX, minY], [maxX, maxY]];
}
