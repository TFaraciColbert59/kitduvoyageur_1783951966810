import { lazy } from 'react';
import { useDemo, ME } from '../../core/store';
import { useMessaging } from './state';
import type { ScreenComponents, Setups } from '../types';
import './messaging.css';

export const screens: ScreenComponents = {
  inbox: lazy(() => import('./Inbox')),
  'chat-thread': lazy(() => import('./ChatThread')),
  'group-info': lazy(() => import('./GroupInfo')),
  'group-settings': lazy(() => import('./GroupSettings')),
  'chat-search': lazy(() => import('./ChatSearch')),
  'share-sheet': lazy(() => import('./ShareSheet')),
  'group-organization-ai': lazy(() => import('./GroupOrganizationAi')),
  'video-call': lazy(() => import('./VideoCall')),
};

const demo = () => useDemo.getState();
const slice = () => useMessaging.getState();

export const setups: Setups = {
  messagingEmpty: () => slice().set((d) => { d.threads = []; }),
  inboxFailed: () => slice().set((d) => { d.inboxFailed = true; }),
  chatQueued: () => demo().set((d) => {
    d.messages.push({ id: 'm-q1', threadId: 't-alpes', authorId: ME, textFr: 'Je ramène la trousse de secours.', atFr: '09:44', state: 'queued' });
  }),
  chatFailed: () => demo().set((d) => {
    d.messages.push({ id: 'm-f1', threadId: 't-alpes', authorId: ME, textFr: 'Pastilles : je prends la boîte.', atFr: '09:46', state: 'failed' });
  }),
  chatSendFails: () => slice().set((d) => { d.failNext = true; }),
  groupLeft: () => slice().set((d) => { const t = d.threads.find((x) => x.id === 't-alpes'); if (t) t.left = true; }),
  membersFailed: () => slice().set((d) => { d.membersFailed = true; }),
  groupMuted: () => slice().set((d) => { const t = d.threads.find((x) => x.id === 't-alpes'); if (t) t.notify = 'muted'; }),
  searchNoResult: () => slice().set((d) => { d.query = 'zzz'; }),
  proposalNone: () => slice().set((d) => { d.proposal = 'none'; }),
  proposalError: () => slice().set((d) => { d.proposal = 'error'; }),
  proposalApplied: () => slice().set((d) => { d.applied = true; d.picks = { 'lig-itin': true, 'lig-kit': true }; }),
};
