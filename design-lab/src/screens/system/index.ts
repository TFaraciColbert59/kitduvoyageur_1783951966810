import { lazy } from 'react';
import { useDemo } from '../../core/store';
import type { ScreenComponents, Setups } from '../types';
export const screens: ScreenComponents = {
  review: lazy(() => import('./Review')),
  'not-found': lazy(() => import('./NotFound')),
  outbox: lazy(() => import('./Outbox')),
};
export const setups: Setups = {
  outboxQueued: () => useDemo.getState().set((d) => {
    d.posts.unshift({ id: 'post-q1', authorId: 'u-tony', textFr: 'Arrivée au refuge du Col de la Vanoise, nuages qui montent.', createdFr: 'à l’instant', media: 2, likes: 0, liked: false, comments: [], state: 'queuedOffline', visibility: 'public' });
    d.outbox = [{ id: 'post-q1', kind: 'post', labelFr: 'Publication : Arrivée au refuge…', sizeMo: 6.4 }, { id: 'rep-q1', kind: 'report', labelFr: 'Signalement : pont emporté', sizeMo: 1.1 }];
  }),
};
