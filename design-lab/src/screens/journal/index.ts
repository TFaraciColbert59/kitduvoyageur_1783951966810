import './journal.css';
import { lazy } from 'react';
import { useDemo } from '../../core/store';
import type { ScreenComponents, Setups } from '../types';
import { jset, setMode, type JournalState } from './state';

export const screens: ScreenComponents = {
  'notebooks-list': lazy(() => import('./Notebooks')),
  'notebook-timeline': lazy(() => import('./Timeline')),
  'memory-add': lazy(() => import('./MemoryAdd')),
  'story-editor': lazy(() => import('./StoryEditor')),
  'memory-map': lazy(() => import('./MemoryMap')),
  'trip-retrospective': lazy(() => import('./Retrospective')),
  'species-identify-camera': lazy(() => import('./IdentifyCamera')),
  'species-identify-result': lazy(() => import('./IdentifyResult')),
  'species-detail': lazy(() => import('./SpeciesDetail')),
  'observation-add': lazy(() => import('./ObservationAdd')),
  'discoveries-collection': lazy(() => import('./Discoveries')),
  'biodiversity-map': lazy(() => import('./BiodiversityMap')),
  'explored-regions': lazy(() => import('./Regions')),
  performances: lazy(() => import('./Performances')),
};
const modes = (id: string, p: string): Setups => ({ [`${p}Loading`]: () => setMode(id, 'loading'), [`${p}Error`]: () => setMode(id, 'error'), [`${p}Empty`]: () => setMode(id, 'empty') });
const j = (f: (d: JournalState) => void) => () => jset(f);
const ident = (phase: JournalState['ident']['phase'], f?: (d: JournalState) => void) => () => jset((d) => { d.ident.phase = phase; d.ident.source = 'camera'; f?.(d); });

export const setups: Setups = {
  ...modes('notebooks-list', 'notebooks'), ...modes('discoveries-collection', 'collection'), ...modes('explored-regions', 'regions'), ...modes('performances', 'perf'),
  timelineEmpty: () => setMode('notebook-timeline', 'empty'), timelineLoading: () => setMode('notebook-timeline', 'loading'),
  timelineRecit: j((d) => { d.timelineTab = 'recit'; }), timelineBilan: j((d) => { d.timelineTab = 'bilan'; }),
  memNoPhoto: j((d) => { d.memDraft.hasPhoto = false; }),
  storyDraft: j((d) => { d.story.save = 'draft'; d.story.text += ' '; }),
  storyFailed: j((d) => { d.story.save = 'failed'; d.story.text += ' '; }),
  storySaved: j((d) => { d.story.save = 'saved'; }),
  storyPrivate: j((d) => { d.story.audience = 'private'; }),
  mapEmpty: () => setMode('memory-map', 'empty'), mapVideos: j((d) => { d.mapFilter = 'video'; d.mapSelected = 'm4'; }),
  retroLoading: () => setMode('trip-retrospective', 'loading'), retroError: () => setMode('trip-retrospective', 'error'),
  identUncertain: ident('uncertain'), identAnalyzing: ident('analyzing'), identAlt: ident('uncertain', (d) => { d.ident.selected = 'c2'; }),
  identConfirmed: () => { ident('uncertain')(); useDemo.getState().set((d) => { d.observations.unshift({ id: 'o-2', speciesFr: 'Knautie des champs (Knautia arvensis)', confidence: 0.58, status: 'confirmed', atFr: 'Aujourd’hui, 10:24' }); }); jset((d) => { d.ident.phase = 'confirmed'; }); },
  identRejected: ident('rejected'), identError: ident('error'), identOffline: ident('analyzing'),
  speciesPending: () => { /* l'observation Edelweiss 58 % (o1) est déjà en attente dans la démo */ }, speciesLoading: () => setMode('species-detail', 'loading'), speciesMissing: () => setMode('species-detail', 'empty'),
  obsNoSpecies: j((d) => { d.obs.speciesId = ''; d.obs.speciesFr = ''; }), obsPublic: j((d) => { d.obs.privacy = 'public'; }),
  collectionConfirmed: () => useDemo.getState().set((d) => { const o = d.observations.find((x) => x.id === 'o1'); if (o) o.status = 'confirmed'; }),
  ...modes('biodiversity-map', 'bio'), bioList: j((d) => { d.atlasTab = 'list'; }),
  regionsList: j((d) => { d.regionsTab = 'list'; }), regionsProgress: j((d) => { d.regionsTab = 'progress'; }),
  perfHistory: j((d) => { d.perfTab = 'history'; }), perfRecords: j((d) => { d.perfTab = 'records'; }), perfImportError: j((d) => { d.gpx = 'error'; }), perfImported: j((d) => { d.imported = true; d.gpx = 'done'; }),
};
