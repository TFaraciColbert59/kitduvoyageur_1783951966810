/**
 * Tranches et machines du domaine account / progress / notifications / devices.
 * Les réglages partagés (prefs, privacy, devices, notifications, points) vivent dans le store global `useDemo`.
 * Ici : uniquement l'état propre au domaine. Toute transition passe par `transition()` (refus journalisé, jamais de faux succès).
 */
import { createSlice } from '../../core/slices';
import type { Transition } from '../../core/machines';

/* ---------- Progression ---------- */
export type ChallengeState = 'active' | 'completed' | 'claimed';
export const CHALLENGE: Transition<ChallengeState, 'REACH' | 'CLAIM'> = {
  active: { REACH: 'completed' },
  completed: { CLAIM: 'claimed' },
};
export interface LedgerEntry { id: string; labelFr: string; pts: number; atFr: string }

export const useProgress = createSlice('acct-progress', {
  level: 14,
  xp: 2450,
  nextXp: 3000,
  statKm: 126,
  statAdventures: 8,
  statDays: 24,
  challenge: { labelFr: 'Tour des lacs alpins', km: 32, goalKm: 50, rewardPts: 500, state: 'active' as ChallengeState },
  /** Points réellement gagnés (historique). Un défi non terminé n'apparaît pas ici. */
  ledger: [
    { id: 'l1', labelFr: 'Randonnée : Col de la Vanoise', pts: 120, atFr: '28 juin' },
    { id: 'l2', labelFr: 'Club : Sortie collective', pts: 80, atFr: '14 juin' },
    { id: 'l3', labelFr: 'Randonnée : Lac de la Rosière', pts: 40, atFr: '7 juin' },
  ] as LedgerEntry[],
  redeemed: [] as string[],
});

/* ---------- Notifications ---------- */
export const useNotifUi = createSlice('acct-notifications', {
  loadFailed: false,
  filter: 'all' as 'all' | 'club' | 'social' | 'safety',
});

/* ---------- Appareils (appairage simulé) ---------- */
export type DeviceState = 'disconnected' | 'pairing' | 'connected' | 'error';
export type DeviceEvent = 'PAIR' | 'CONNECT' | 'REFUSE' | 'RETRY' | 'CANCEL' | 'UNPAIR';
export const DEVICE: Transition<DeviceState, DeviceEvent> = {
  disconnected: { PAIR: 'pairing' },
  pairing: { CONNECT: 'connected', REFUSE: 'error', CANCEL: 'disconnected' },
  error: { RETRY: 'pairing', CANCEL: 'disconnected' },
  connected: { UNPAIR: 'disconnected' },
};

/* ---------- Compte : suppression (programmée, simulée) ---------- */
export type DeletionState = 'none' | 'scheduled';
export const DELETION: Transition<DeletionState, 'CONFIRM' | 'CANCEL'> = {
  none: { CONFIRM: 'scheduled' },
  scheduled: { CANCEL: 'none' },
};
export const DELETE_WORD = 'SUPPRIMER';

export const useAccount = createSlice('acct-account', {
  deletion: 'none' as DeletionState,
  typedWord: '',
  twoFactor: true,
  statsVisible: true,
  sessions: [
    { id: 'ss1', labelFr: 'iPhone (cet appareil)', subFr: 'Lyon · aujourd’hui à 10:24', current: true },
    { id: 'ss2', labelFr: 'MacBook', subFr: 'Lyon · hier à 18:07', current: false },
    { id: 'ss3', labelFr: 'iPad', subFr: 'Annecy · 12 juil. à 09:16', current: false },
  ],
  faqOpen: null as string | null,
  helpQuery: '',
});
