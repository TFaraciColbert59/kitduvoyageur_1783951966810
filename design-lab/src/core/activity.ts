/**
 * Accès aux profils d'activité générés (design-lab/profiles/*.json, v1.0.0) + géométrie de démo.
 * La randonnée (hiking) utilise les tracés héros de la tranche intégrée (Vanoise).
 */
import { useEffect, useState } from 'react';
import index from '../generated/activity-index.json';
import { activityGeo, HERO_POIS, HERO_ROUTES, type ActivityDemoGeo } from '../map/demoGeo';

export type Profile = any; // forme : docs/handoff/activity-profile.schema.json
const loaders = import.meta.glob('../../profiles/*.json', { import: 'default' }) as Record<string, () => Promise<Profile>>;
const cache = new Map<string, Profile>();

export const ACTIVITY_INDEX = index;
export const activityMeta = (id: string) => index.activities.find((a) => a.id === id);

export async function loadProfile(id: string): Promise<Profile | null> {
  if (cache.has(id)) return cache.get(id);
  const l = loaders[`../../profiles/${id}.json`];
  if (!l) return null;
  const p = await l(); cache.set(id, p); return p;
}
export function useProfile(id: string): Profile | null | undefined {
  const [p, setP] = useState<Profile | null | undefined>(cache.get(id));
  useEffect(() => { let alive = true; setP(cache.get(id)); loadProfile(id).then((v) => alive && setP(v)); return () => { alive = false; }; }, [id]);
  return p;
}
const geoCache = new Map<string, ActivityDemoGeo>();
export function geoFor(p: Profile): ActivityDemoGeo {
  if (!p) return { routes: [], pois: [], areas: [], center: [6.75, 45.39] };
  if (geoCache.has(p.id)) return geoCache.get(p.id)!;
  const g = p.id === 'hiking' ? { routes: HERO_ROUTES, pois: HERO_POIS, areas: [], center: [6.745, 45.39] as [number, number] } : activityGeo(p);
  geoCache.set(p.id, g); return g;
}
/** Libellés FR des clés de métriques du dépôt (cockpitGridFields, mapCapsule3Kpis). Inconnu → clé lisible. */
export const METRIC_FR: Record<string, string> = {
  distance: 'Distance', moving_time: 'Temps en mouvement', duration: 'Durée', elev_gain: 'D+', elev_gain_loss: 'D+ / D−', altitude_m: 'Altitude',
  pace_instant: 'Allure', pace_avg: 'Allure moy.', pace_gap: 'Allure ajustée', hr_zone: 'Zone FC', heart_rate: 'FC', cadence_spm: 'Cadence', cadence_rpm: 'Cadence',
  power_w: 'Puissance', speed_kmh: 'Vitesse', speed_kn: 'Vitesse (nds)', eta_remaining: 'Arrivée estimée', sunset_hm: 'Coucher du soleil', vam_mh: 'Vitesse asc.',
  pace_100m: 'Allure /100 m', swolf: 'SWOLF', pace_or_speed: 'Allure', rpe_1_10: 'Effort ressenti', altitude_max: 'Altitude max', depth_m: 'Profondeur',
};
export const metricFr = (k: string) => METRIC_FR[k] ?? k.replace(/_/g, ' ');
