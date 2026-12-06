import { lazy } from 'react';
import { useDemo } from '../../core/store';
import { useAuth } from './local';
import type { ScreenComponents, Setups } from '../types';

export const screens: ScreenComponents = {
  'onboarding-welcome': lazy(() => import('./Welcome')),
  'onboarding-activities': lazy(() => import('./Activities')),
  'onboarding-create-account': lazy(() => import('./CreateAccount')),
  'auth-login': lazy(() => import('./Login')),
  'profile-edit': lazy(() => import('./ProfileEdit')),
  'activity-preferences': lazy(() => import('./ActivityPrefs')),
  'session-expired': lazy(() => import('./SessionExpired')),
  'permissions-primer': lazy(() => import('./PermissionsPrimer')),
};

const A = () => useAuth.getState();
export const setups: Setups = {
  familiesThree: () => A().set((d) => { d.families = ['hiking_trekking', 'cycling_mobility', 'nature_science_photo']; d.mainActivity = 'hiking'; }),
  familiesMax: () => A().set((d) => { d.families = ['hiking_trekking', 'cycling_mobility', 'alpinism_vertical', 'snow_winter', 'nautical_wind_glide']; d.mainActivity = 'hiking'; }),
  focusSignupEmail: () => { setTimeout(() => (document.querySelector('[data-testid=signup-email]') as HTMLElement | null)?.focus(), 500); },
  signupInvalid: () => { A().set((d) => { d.signup.email = 'tony@lkdv'; d.signup.password = 'abc'; d.signup.submitted = true; }); setTimeout(() => (document.querySelector('[data-testid=signup-email]') as HTMLElement | null)?.focus(), 500); },
  signupExists: () => A().set((d) => { d.signup.email = 'tony@lkdv.demo'; d.signup.password = 'Montagne2026'; d.signup.tos = true; d.signup.submitted = true; d.signup.state = 'existsError'; }),
  signupOffline: () => A().set((d) => { d.signup.email = 'claire@exemple.fr'; d.signup.password = 'Montagne2026'; d.signup.tos = true; d.signup.submitted = true; d.signup.state = 'offlineError'; }),
  loginInvalid: () => A().set((d) => { d.login.email = 'tony@lkdv.demo'; d.login.password = 'mauvais'; d.login.state = 'invalid'; }),
  loginOffline: () => A().set((d) => { d.login.email = 'tony@lkdv.demo'; d.login.password = DEMO_PWD; d.login.state = 'offline'; }),
  loginMagicSent: () => A().set((d) => { d.login.mode = 'magic'; d.login.email = 'tony@lkdv.demo'; d.login.state = 'linkSent'; }),
  profileOnboarding: () => A().set((d) => { d.flow = 'onboarding'; }),
  profileDirty: () => A().set((d) => { d.draft.name = 'Tony M.'; d.draft.place = 'Pralognan-la-Vanoise'; d.draft.dirty = true; }),
  expiredWithDraft: () => { useDemo.getState().set((d) => { d.env.session = 'expired'; }); A().set((d) => { d.draft.name = 'Tony M.'; d.draft.place = 'Pralognan-la-Vanoise'; d.draft.dirty = true; }); },
  reconnectBad: () => { useDemo.getState().set((d) => { d.env.session = 'expired'; }); A().set((d) => { d.reconnect = { password: 'mauvais', error: 'bad' }; d.draft.dirty = true; d.draft.name = 'Tony M.'; }); },
  prefsMax: () => A().set((d) => { d.prefs.favorites = ['hiking', 'road_cycling', 'mountaineering', 'trekking_bivouac', 'alpine_ski']; }),
  prefsEmpty: () => A().set((d) => { d.prefs.favorites = []; }),
};
const DEMO_PWD = 'Alpes2026';
