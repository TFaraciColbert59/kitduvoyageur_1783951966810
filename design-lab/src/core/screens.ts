/**
 * Contrat des écrans de la maquette. Les MÉTADONNÉES (pures, sans React) alimentent :
 *   - le routeur (onglet, écran sous-jacent d'une feuille),
 *   - l'index de revue (#/review),
 *   - scripts/build-registries.ts → registry/screen-registry.json (+ vue .md), matrice, couverture.
 * Règle : un écran = une entrée ; chaque état listé doit être atteignable via `#/<id>?state=<stateId>`.
 */
import type { DemoState, Prefs } from './store';

export type Tab = 'explorer' | 'prepare' | 'go' | 'world';
export type Domain = 'onboarding' | 'home' | 'explorer' | 'compas' | 'route' | 'navigation' | 'safety' | 'offline' | 'trips' | 'booking' | 'budget'
  | 'kit' | 'shop' | 'marketplace' | 'social' | 'clubs' | 'messaging' | 'journal' | 'atlas' | 'progress' | 'notifications' | 'devices' | 'account' | 'system' | 'activity';
export type Status = 'existing-verified' | 'target' | 'dependency' | 'out-of-scope';
export type Kind = 'screen' | 'sheet' | 'modal' | 'fullscreen';

export interface StateDef {
  id: string;
  labelFr: string;
  env?: Partial<DemoState['env']>;
  perms?: Partial<DemoState['perms']>;
  prefs?: Partial<Prefs>;
  /** Nom d'une fonction de préparation exportée par le domaine (setups) : modifie le store de démo. */
  setup?: string;
  noteFr?: string;
}

export interface ScreenMeta {
  id: string;
  titleFr: string;
  domain: Domain;
  kind: Kind;
  tab: Tab | null;
  /** Pour une feuille/modale : écran rendu en dessous quand on l'ouvre directement. */
  under?: string;
  /** Fichier du composant, relatif à src/screens/. */
  file: string;
  params?: string[];
  status: Status;
  /** Route du dépôt correspondante (Next.js), ou null si cible sans équivalent. */
  repoRoute?: string | null;
  repoFiles?: string[];
  /** Références visuelles (chemins relatifs à docs/design/lkdv-liquid-glass/ du commit 5b1b5c5). */
  refs?: string[];
  /** Identifiants du registre cible visuel (docs/inventory/visual-03 §B) couverts par cet écran. */
  refIds?: string[];
  entry: string[];
  exits: string[];
  deps?: string[];
  states: StateDef[];
  descriptionFr: string;
  platformNotesFr?: string;
}

export const TAB_ROOT: Record<Tab, string> = { explorer: 'explorer', prepare: 'prepare', go: 'go', world: 'world' };

export const DEFAULT_STATE: StateDef = { id: 'default', labelFr: 'Par défaut' };
export const ns = (...s: StateDef[]): StateDef[] => [DEFAULT_STATE, ...s];

/** Onglet d'un domaine (écrans poussés : la barre d'onglets reste visible, comme sur les planches). */
export const DOMAIN_TAB: Record<Domain, Tab | null> = {
  explorer: 'explorer', route: 'explorer', safety: 'go', offline: 'prepare',
  compas: 'prepare', trips: 'prepare', booking: 'prepare', budget: 'prepare', kit: 'prepare', shop: 'prepare', marketplace: 'prepare',
  navigation: 'go', activity: 'go',
  social: 'world', clubs: 'world', messaging: 'world', journal: 'world', atlas: 'world', progress: 'world', notifications: 'world', devices: 'world', account: 'world', home: 'world',
  onboarding: null, system: null,
};
