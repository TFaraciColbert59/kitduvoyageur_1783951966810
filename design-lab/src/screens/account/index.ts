import { lazy } from 'react';
import { useDemo } from '../../core/store';
import type { ScreenComponents, Setups } from '../types';
import { useProgress, useNotifUi, useAccount } from './state';

export const screens: ScreenComponents = {
  'settings-home': lazy(() => import('./SettingsHome')),
  'progression-home': lazy(() => import('./ProgressionHome')),
  'points-rewards': lazy(() => import('./PointsRewards')),
  notifications: lazy(() => import('./Notifications')),
  devices: lazy(() => import('./Devices')),
  'privacy-settings': lazy(() => import('./PrivacySettings')),
  'account-security': lazy(() => import('./AccountSecurity')),
  'account-delete-confirm': lazy(() => import('./AccountDeleteConfirm')),
  'accessibility-settings': lazy(() => import('./Accessibility')),
  'sunlight-mode': lazy(() => import('./SunlightMode')),
  'help-center': lazy(() => import('./HelpCenter')),
};

export const setups: Setups = {
  progressEmpty: () => {
    useProgress.getState().set((d) => { d.statKm = 0; d.statAdventures = 0; d.statDays = 0; d.ledger = []; d.challenge.km = 0; });
  },
  progressChallengeDone: () => {
    useProgress.getState().set((d) => { d.challenge.km = d.challenge.goalKm; });
  },
  pointsInsufficient: () => useDemo.getState().set((d) => { d.points = 1200; }),
  pointsEmptyLedger: () => useProgress.getState().set((d) => { d.ledger = []; }),
  notificationsEmpty: () => useDemo.getState().set((d) => { d.notifications = []; }),
  notificationsError: () => useNotifUi.getState().set((d) => { d.loadFailed = true; }),
  devicesPairing: () => useDemo.getState().set((d) => { d.devices.hr = 'pairing'; }),
  devicesError: () => useDemo.getState().set((d) => { d.devices.hr = 'error'; }),
  deletionScheduled: () => useAccount.getState().set((d) => { d.deletion = 'scheduled'; }),
};
