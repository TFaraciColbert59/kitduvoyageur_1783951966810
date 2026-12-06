/** Tranche d'état du journal et de l'atlas (remise à zéro avec la démo) + machines locales. */
import { createSlice } from '../../core/slices';
import { transition } from '../../core/transition';
import { useDemo } from '../../core/store';
import type { Transition } from '../../core/machines';
import type { GroupFilter, Species } from './data';
import { SPECIES } from './data';

/** Sauvegarde du récit : brouillon → enregistré ; hors ligne = échec récupérable (le texte reste sur l'appareil). */
export type SaveState = 'draft' | 'saved' | 'failed';
export type SaveEvent = 'EDIT' | 'SAVE_OK' | 'SAVE_FAIL' | 'RETRY_OK' | 'RETRY_FAIL';
export const STORY_SAVE: Transition<SaveState, SaveEvent> = {
  draft: { EDIT: 'draft', SAVE_OK: 'saved', SAVE_FAIL: 'failed' },
  saved: { EDIT: 'draft' },
  failed: { EDIT: 'failed', RETRY_OK: 'saved', RETRY_FAIL: 'failed' },
};

/** Identification : jamais confirmée automatiquement ; seul l'utilisateur confirme ou rejette. */
export type IdentPhase = 'idle' | 'analyzing' | 'uncertain' | 'confirmed' | 'rejected' | 'error';
export type IdentEvent = 'CAPTURE' | 'RESULT' | 'FAIL' | 'CONFIRM' | 'REJECT' | 'RETRY';
export const IDENT: Transition<IdentPhase, IdentEvent> = {
  idle: { CAPTURE: 'analyzing' },
  analyzing: { RESULT: 'uncertain', FAIL: 'error' },
  uncertain: { CONFIRM: 'confirmed', REJECT: 'rejected', RETRY: 'idle' },
  error: { RETRY: 'idle' },
  rejected: { RETRY: 'idle' },
  confirmed: {},
};

export interface JournalState {
  notebookTab: 'mine' | 'shared';
  day: number;
  timelineTab: 'chrono' | 'recit' | 'souvenirs' | 'bilan';
  openStep: string;
  memDraft: { placeFr: string; dateFr: string; noteFr: string; visibility: 'private' | 'friends' | 'public'; hasPhoto: boolean; saved: boolean };
  memories: { id: string; titleFr: string; placeFr: string; dateFr: string }[];
  story: { title: string; text: string; tags: string[]; save: SaveState; savedAtFr: string; tab: 'edit' | 'comments' | 'history'; audience: 'group' | 'private' };
  mapFilter: 'all' | 'photo' | 'video' | 'step';
  mapSelected: string | null;
  retro: { status: 'ready' | 'generating' | 'error'; title: string; exported: boolean; shared: boolean; chapters: number };
  ident: { phase: IdentPhase; selected: string; source: 'camera' | 'import' | null; criteriaOpen: boolean; error: boolean };
  obs: { speciesFr: string; speciesId: string; dateFr: string; hasPhoto: boolean; locOn: boolean; collection: string; noteFr: string; privacy: 'public' | 'shared' | 'private' };
  atlasTab: 'map' | 'list' | 'collections';
  groupFilter: GroupFilter;
  query: string;
  regionsTab: 'map' | 'list' | 'progress';
  perfTab: 'overview' | 'history' | 'records';
  perfRange: number;
  perfLoading: boolean;
  gpx: 'idle' | 'importing' | 'done' | 'error';
  /** États d'écran persistants (loading / error / empty) par id d'écran. */
  mode: Record<string, 'loading' | 'error' | 'empty'>;
  created: { id: string; titleFr: string }[];
  published: boolean;
  savedSpecies: string[];
  imported: boolean;
  playing: boolean;
  regionSel: string;
}

export const INITIAL_J: JournalState = {
  notebookTab: 'mine', day: 1, timelineTab: 'chrono', openStep: 's3',
  memDraft: { placeFr: 'Lac de Roselend', dateFr: '12 juillet', noteFr: 'Le calme du lac au lever du jour, les névés encore présents sur les crêtes.', visibility: 'private', hasPhoto: true, saved: false },
  memories: [],
  story: { title: 'Jour 2 – Col de la Vanoise', text: 'Une journée inoubliable ! La montée au col offre des panoramas spectaculaires sur les Alpes. L’effort est largement récompensé par la vue et cette belle ambiance de groupe.', tags: ['Col de la Vanoise', 'Randonnée'], save: 'saved', savedAtFr: '14:27', tab: 'edit', audience: 'group' },
  mapFilter: 'all', mapSelected: 'm1',
  retro: { status: 'ready', title: 'Les Alpes, entre lacs et sommets', exported: false, shared: false, chapters: 4 },
  ident: { phase: 'idle', selected: 'c1', source: null, criteriaOpen: false, error: false },
  obs: { speciesFr: 'Knautie des champs', speciesId: 'sp-knautie', dateFr: 'Aujourd’hui, 10:24', hasPhoto: true, locOn: true, collection: 'Flore des Alpes', noteFr: 'Prairie en lisière de forêt.', privacy: 'private' },
  atlasTab: 'map', groupFilter: 'Toutes', query: '', regionsTab: 'map', perfTab: 'overview', perfRange: 6, perfLoading: false, gpx: 'idle',
  mode: {}, created: [], published: false, savedSpecies: [], imported: false, playing: false, regionSel: 'r-alpes-nord',
};
export const useJournal = createSlice('journal', INITIAL_J);
export const jset = (fn: (d: JournalState) => void) => useJournal.getState().set(fn);
export const jget = () => useJournal.getState();

export function storyEv(e: SaveEvent): boolean {
  const cur = jget().story.save;
  const nxt = transition(STORY_SAVE, cur, e, 'carnet-récit');
  if (!nxt) return false;
  jset((d) => { d.story.save = nxt; if (nxt === 'saved') d.story.savedAtFr = '14:31'; });
  return true;
}
export function identEv(e: IdentEvent): boolean {
  const cur = jget().ident.phase;
  const nxt = transition(IDENT, cur, e, 'identification');
  if (!nxt) return false;
  jset((d) => { d.ident.phase = nxt; });
  return true;
}
/** Enregistre la décision de l'utilisateur dans le store global (observations). Jamais appelée automatiquement. */
export function decideIdentification(decision: 'confirmed' | 'rejected', nameFr: string, latin: string, pct: number): boolean {
  if (!identEv(decision === 'confirmed' ? 'CONFIRM' : 'REJECT')) return false;
  useDemo.getState().set((d) => {
    d.observations.unshift({ id: `o-${d.observations.length + 1}`, speciesFr: `${nameFr} (${latin})`, confidence: pct / 100, status: decision, atFr: 'Aujourd’hui, 10:24' });
  });
  return true;
}
/** Décision sur une observation déjà en attente (ex. Edelweiss 58 %). */
export function decideObservation(id: string, status: 'confirmed' | 'rejected') {
  useDemo.getState().set((d) => { const o = d.observations.find((x) => x.id === id); if (o && o.status === 'unconfirmed') o.status = status; });
}

export const setMode = (id: string, m: 'loading' | 'error' | 'empty' | null) => jset((d) => { if (m) d.mode[id] = m; else delete d.mode[id]; });
/** Relance après erreur : refusé hors ligne (aucun faux succès). */
export function retryMode(id: string): boolean {
  if (useDemo.getState().env.net === 'offline') { useDemo.getState().toast({ tone: 'warning', textFr: 'Toujours hors ligne : réessayez au retour du réseau.' }); return false; }
  setMode(id, null); return true;
}

type Obs = { id: string; speciesFr: string; confidence: number; status: 'unconfirmed' | 'confirmed' | 'rejected'; atFr: string };
const UNCONFIRMED_BASE = new Set(['sp-edelweiss', 'sp-gentiane']);
export function speciesStat(sp: Species, obs: Obs[]) {
  const mine = obs.filter((o) => o.speciesFr.startsWith(sp.nameFr));
  const confirmed = mine.filter((o) => o.status === 'confirmed').length, pending = mine.filter((o) => o.status === 'unconfirmed');
  const baseOk = sp.baseObs > 0 && !UNCONFIRMED_BASE.has(sp.id);
  return { count: sp.baseObs + confirmed, done: baseOk || confirmed > 0, pending, newlyDone: !baseOk && confirmed > 0, visible: sp.baseObs + confirmed + pending.length > 0 };
}
export const BASE_DONE = 47;
export function collectionCount(obs: Obs[]) { return BASE_DONE + SPECIES.filter((s) => speciesStat(s, obs).newlyDone).length; }
