import 'server-only';

/**
 * Chantier 3A — Client Open-Data `refuges.info` (0 €, licence CC-BY-SA, sans clé API).
 * Récupère les vrais refuges gardés, cabanes non gardées et gîtes d'étape alpins/pyrénéens/européens
 * avec leur capacité (places), altitude et statut d'ouverture.
 */

export interface RefugesInfoHut {
  id: string;
  name: string;
  kind: 'refuge' | 'cabane' | 'gite';
  lat: number;
  lon: number;
  elevationM: number | null;
  places: number | null;
  guarded: boolean;
  state: string | null;
  label: string;
}

/**
 * Parseur pur du GeoJSON retourné par `https://www.refuges.info/api/bbox`.
 */
export function parseRefugesInfoFeatures(raw: unknown): RefugesInfoHut[] {
  if (!raw || typeof raw !== 'object') return [];
  const fc = raw as { features?: unknown };
  if (!Array.isArray(fc.features)) return [];

  const huts: RefugesInfoHut[] = [];
  for (const feat of fc.features) {
    if (!feat || typeof feat !== 'object') continue;
    const f = feat as Record<string, unknown>;
    const geom = f.geometry as { coordinates?: unknown } | undefined;
    const props = f.properties as Record<string, unknown> | undefined;
    if (!geom || !Array.isArray(geom.coordinates) || geom.coordinates.length < 2 || !props) {
      continue;
    }
    const lon = Number(geom.coordinates[0]);
    const lat = Number(geom.coordinates[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const name = typeof props.nom === 'string' ? props.nom.trim() : '';
    if (!name) continue;

    const typeObj = props.type as { valeur?: unknown } | undefined;
    const typeVal = String(typeObj?.valeur ?? '').toLowerCase();
    const kind: 'refuge' | 'cabane' | 'gite' = typeVal.includes('gite') || typeVal.includes('gîte')
      ? 'gite'
      : typeVal.includes('refuge')
        ? 'refuge'
        : 'cabane';

    const coordObj = props.coord as { alt?: unknown } | undefined;
    const altRaw = Number(coordObj?.alt ?? props.altitude);
    const elevationM = Number.isFinite(altRaw) && altRaw > 0 ? Math.round(altRaw) : null;

    const placesObj = props.places as { valeur?: unknown } | undefined;
    const placesRaw = Number(placesObj?.valeur ?? props.places);
    const places = Number.isFinite(placesRaw) && placesRaw > 0 ? Math.round(placesRaw) : null;

    const etatObj = props.etat as { valeur?: unknown } | undefined;
    const state = typeof etatObj?.valeur === 'string' ? etatObj.valeur.trim() : null;
    if (state && /(détruit|fermé définitivement|inutilisable)/i.test(state)) {
      continue;
    }

    const guarded = kind === 'refuge' || kind === 'gite';
    const metaParts: string[] = [];
    if (elevationM) metaParts.push(`${elevationM} m`);
    if (places) metaParts.push(`${places} pl.`);
    if (state && !/ouvert/i.test(state)) metaParts.push(state);
    const label = metaParts.length > 0 ? `${name} (${metaParts.join(' · ')})` : name;

    huts.push({
      id: `refuges-info-${String(props.id ?? f.id ?? name)}`,
      name,
      kind,
      lat,
      lon,
      elevationM,
      places,
      guarded,
      state,
      label,
    });
  }

  return huts;
}

/**
 * Interroge `refuges.info` dans une bbox autour d'une étape européenne.
 * Retourne `[]` hors Europe ou en cas de timeout/indisponibilité (`3.5s` max).
 */
export async function fetchRefugesInfoBbox(params: {
  lat: number;
  lon: number;
  radiusDeg?: number;
  signal?: AbortSignal;
}): Promise<RefugesInfoHut[]> {
  const { lat, lon, radiusDeg = 0.16, signal } = params;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
  // Couverture refuges.info principalement Europe alpine/pyrénéenne/corse/scandinave
  if (lat < 35 || lat > 72 || lon < -12 || lon > 32) return [];

  const minLon = (lon - radiusDeg).toFixed(4);
  const minLat = (lat - radiusDeg).toFixed(4);
  const maxLon = (lon + radiusDeg).toFixed(4);
  const maxLat = (lat + radiusDeg).toFixed(4);

  const url =
    `https://www.refuges.info/api/bbox?bbox=${minLon},${minLat},${maxLon},${maxLat}` +
    `&type_points=cabane,refuge,gite&nb_points=20`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'LeKitDuVoyageur/1.0 (+https://lekitduvoyageur.fr)',
      },
      signal: signal ?? AbortSignal.timeout(3_500),
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const json = (await res.json()) as unknown;
    return parseRefugesInfoFeatures(json);
  } catch {
    return [];
  }
}
