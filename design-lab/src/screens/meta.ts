/** Agrégat des métadonnées d'écrans (pur TS, lisible par les scripts Node). Un dossier = un domaine = un propriétaire. */
import { DOMAIN_TAB, TAB_ROOT, type ScreenMeta, type Tab } from '../core/screens';
import hubs from './hubs/meta';
import explorer from './explorer/meta';
import discover from './discover/meta';
import prepare from './prepare/meta';
import compas from './compas/meta';
import navigation from './navigation/meta';
import trips from './trips/meta';
import safety from './safety/meta';
import kit from './kit/meta';
import shop from './shop/meta';
import social from './social/meta';
import community from './community/meta';
import clubs from './clubs/meta';
import messaging from './messaging/meta';
import journal from './journal/meta';
import account from './account/meta';
import home from './home/meta';
import system from './system/meta';
import activity from './activity/meta';

export const SCREEN_FOLDERS = ["hubs", "explorer", "discover", "prepare", "compas", "navigation", "trips", "safety", "kit", "shop", "social", "community", "clubs", "messaging", "journal", "account", "home", "system", "activity"] as const;
export const SCREEN_META: ScreenMeta[] = [...hubs, ...explorer, ...discover, ...prepare, ...compas, ...navigation, ...trips, ...safety, ...kit, ...shop, ...social, ...community, ...clubs, ...messaging, ...journal, ...account, ...home, ...system, ...activity];
export const META_BY_ID: Record<string, ScreenMeta> = Object.fromEntries(SCREEN_META.map((m) => [m.id, m]));
export function tabOfMeta(id: string): Tab | null {
  const m = META_BY_ID[id];
  if (!m) return null;
  if (m.tab) return m.tab;
  if (m.under) return tabOfMeta(m.under);
  return DOMAIN_TAB[m.domain] ?? null;
}
/** Racine d'onglet = écran déclaré `tab` (pas de retour par glissement depuis une racine). */
export const isTabRoot = (id: string): boolean => Object.values(TAB_ROOT).includes(id);
