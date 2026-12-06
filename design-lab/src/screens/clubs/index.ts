import { lazy } from 'react';
import { useDemo, type DemoState } from '../../core/store';
import { useClubs, type ClubsSlice } from './data';
import type { ScreenComponents, Setups } from '../types';

export const screens: ScreenComponents = {
  'clubs-explore-map': lazy(() => import('./ClubsExplore')),
  'club-detail': lazy(() => import('./ClubDetail')),
  'club-create': lazy(() => import('./ClubCreate')),
  'outing-detail': lazy(() => import('./OutingDetail')),
  'outing-create': lazy(() => import('./OutingCreate')),
  'outings-calendar': lazy(() => import('./OutingsCalendar')),
  'outing-admin': lazy(() => import('./OutingAdmin')),
  'partner-request': lazy(() => import('./PartnerRequest')),
  'club-leaderboard': lazy(() => import('./ClubLeaderboard')),
  'challenge-detail': lazy(() => import('./ChallengeDetail')),
};
const g = (f: (d: DemoState) => void) => useDemo.getState().set(f);
const c = (f: (d: ClubsSlice) => void) => useClubs.getState().set(f);
const LB = 'outing-lacblanc';
export const setups: Setups = {
  clubsLoading: () => c((d) => { d.sim = 'loading'; }),
  clubsError: () => c((d) => { d.sim = 'error'; }),
  clubNonMember: () => g((d) => { d.clubs.joined = d.clubs.joined.filter((x) => x !== 'club-vanoise'); delete d.clubs.role['club-vanoise']; }),
  clubOrganizer: () => g((d) => { d.clubs.role['club-vanoise'] = 'organisateur'; }),
  outingRequested: () => g((d) => { d.clubs.enroll[LB] = 'requested'; }),
  outingEnrolled: () => g((d) => { d.clubs.enroll[LB] = 'enrolled'; }),
  outingFull: () => c((d) => { d.baseOverride[LB] = 12; }),
  outingWaitlisted: () => { c((d) => { d.baseOverride[LB] = 12; }); g((d) => { d.clubs.enroll[LB] = 'waitlisted'; }); },
  outingNonMember: () => g((d) => { d.clubs.joined = d.clubs.joined.filter((x) => x !== 'club-vanoise'); delete d.clubs.role['club-vanoise']; }),
  adminTonyRequest: () => g((d) => { d.clubs.enroll[LB] = 'requested'; }),
  adminNonOrganizer: () => c((d) => { d.actor[LB] = 'u-tony'; }),
  adminNearFull: () => c((d) => { d.baseOverride[LB] = 11; }),
  adminFull: () => c((d) => { d.baseOverride[LB] = 12; }),
  adminEmpty: () => c((d) => { d.reqs[LB] = []; }),
  calMine: () => { g((d) => { d.clubs.enroll[LB] = 'enrolled'; }); c((d) => { d.calTab = 'mine'; }); },
  calInvites: () => c((d) => { d.calTab = 'inv'; }),
  calInvitesEmpty: () => c((d) => { d.calTab = 'inv'; d.invites.forEach((i) => { i.status = 'declined'; }); }),
  partnerFilled: () => c((d) => { d.partner.message = 'Je cherche des compagnons pour une randonnée d’une journée ce week-end.'; d.partner.avail = ['Ce week-end']; }),
  partnerQueued: () => { g((d) => { d.outbox.push({ id: 'ob-partner-1', kind: 'message', labelFr: 'Demande de partenaires (1)', sizeMo: 0.1 }); }); c((d) => { d.partner.message = 'Je cherche des compagnons pour une randonnée.'; d.partner.selected = ['u-claire']; d.partner.state = 'queued'; }); },
  challenge4: () => c((d) => { d.challenge.done = ['l-annecy', 'l-rosiere', 'l-blanc', 'l-merlet']; }),
  challengeDone: () => c((d) => { d.challenge.done = ['l-annecy', 'l-rosiere', 'l-blanc', 'l-merlet', 'l-vanoise']; d.challenge.credited = true; }),
  lbEmpty: () => c((d) => { d.board.empty = true; }),
  lbAfterChallenge: () => c((d) => { d.challenge.done = ['l-annecy', 'l-rosiere', 'l-blanc', 'l-merlet', 'l-vanoise']; d.challenge.credited = true; }),
  lbNonMember: () => g((d) => { d.clubs.joined = []; delete d.clubs.role['club-vanoise']; }),
  outingMember: () => g((d) => { d.clubs.role['club-trail-annecy'] = 'membre'; d.clubs.joined.push('club-trail-annecy'); }),
};
