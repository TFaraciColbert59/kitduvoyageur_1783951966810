import { lazy } from 'react';
import { useDemo, type DemoState } from '../../core/store';
import type { ScreenComponents, Setups } from '../types';
export const screens: ScreenComponents = {
  explorer: lazy(() => import('./Explorer')),
  'route-detail': lazy(() => import('./RouteDetail')),
  'explorer-compare': lazy(() => import('./Compare')),
  'poi-detail': lazy(() => import('./PoiDetail')),
  'activity-picker': lazy(() => import('./ActivityPicker')),
};
const set = (f: (d: DemoState) => void) => useDemo.getState().set(f);
export const setups: Setups = {
  explorerZoneInstalled: () => set((d) => { d.downloads.vanoise.state = 'installed'; d.downloads.vanoise.progress = 100; }),
  explorerEmpty: () => set((d) => { d.explorer.difficulty = 'hard'; d.explorer.maxHours = 3; }),
  routeSegment: () => set((d) => { d.explorer.selectedRouteId = 'vanoise-col'; d.explorer.selectedSegmentId = 'vanoise-col-s2'; }),
  compareSingle: () => set((d) => { d.explorer.compare = ['vanoise-col']; }),
  poiUnknown: () => set((d) => { d.explorer.selectedPoiId = 'p-chaviere'; }),
};
