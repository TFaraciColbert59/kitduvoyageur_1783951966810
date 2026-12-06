/** Données déterministes + tranche d'état du domaine « clubs » (clubs, sorties, demandes, défi, partenaires). Tout est fictif. */
import { createSlice } from '../../core/slices';
import { useDemo } from '../../core/store';
import { PEOPLE } from '../../data/people';

export interface Club {
  id: string; nameFr: string; activityFr: string; placeFr: string; coord: [number, number]; privacy: 'public' | 'private';
  members: number; perMonthFr: string; bioFr: string; kind: 'mountain' | 'lake' | 'snow' | 'forest'; src?: string; organizerId: string;
}
export const CLUBS: Club[] = [
  { id: 'club-vanoise', nameFr: 'Vanoise Ensemble', activityFr: 'Randonnée', placeFr: 'Pralognan-la-Vanoise', coord: [6.7236, 45.3825], privacy: 'public', members: 27, perMonthFr: '2–3', organizerId: 'u-lea',
    bioFr: 'Un club convivial pour randonner dans le parc de la Vanoise, de la balade au refuge.', kind: 'mountain', src: './imagery/vanoise-lac.jpg' },
  { id: 'club-trail-annecy', nameFr: 'Trail Annecy', activityFr: 'Trail', placeFr: 'Annecy', coord: [6.1294, 45.8992], privacy: 'public', members: 63, perMonthFr: '4–6', organizerId: 'u-tony',
    bioFr: 'Sorties trail autour du lac et du Semnoz, tous niveaux, rythme libre.', kind: 'lake', src: './imagery/vanoise-lac.jpg' },
  { id: 'club-expe', nameFr: 'Expéditions 4 000', activityFr: 'Alpinisme', placeFr: 'Chamonix', coord: [6.8694, 45.9237], privacy: 'private', members: 19, perMonthFr: '1–2', organizerId: 'u-mathieu',
    bioFr: 'Cordées encadrées en haute montagne. Adhésion sur invitation ou demande validée par l’organisateur.', kind: 'snow' },
  { id: 'club-lacs', nameFr: 'Montagnes & Lacs', activityFr: 'Randonnée', placeFr: 'Annecy', coord: [6.15, 45.87], privacy: 'public', members: 41, perMonthFr: '2', organizerId: 'u-claire',
    bioFr: 'Lacs d’altitude et bivouacs doux autour d’Annecy.', kind: 'lake' },
];

export interface Outing {
  id: string; clubId: string; nameFr: string; dateFr: string; day: number; endDay?: number; timeFr: string; meetFr: string; activityFr: string; levelFr: 'Facile' | 'Intermédiaire' | 'Difficile';
  km: number; gain: number; capacity: number; base: number; organizerId: string; kind: 'mountain' | 'lake' | 'snow' | 'forest'; src?: string; noteFr: string;
  gearFr: { icon: string; label: string }[]; privacyFr: string;
}
/** Juillet 2026 (le 1er = mercredi). `base` = inscrits hors vous. */
export const OUTINGS: Outing[] = [
  { id: 'outing-lacblanc', clubId: 'club-vanoise', nameFr: 'Lac Blanc', dateFr: 'Sam. 18 juil.', day: 18, timeFr: '7 h 30', meetFr: 'Départ de la Flégère (Chamonix)', activityFr: 'Randonnée', levelFr: 'Intermédiaire',
    km: 7.4, gain: 420, capacity: 12, base: 4, organizerId: 'u-lea', kind: 'lake', src: './imagery/vanoise-lac.jpg', noteFr: 'Boucle avec vue sur le massif du Mont-Blanc. Pause pique-nique au lac. Inscription validée par l’organisatrice.',
    gearFr: [{ icon: 'footprints', label: 'Chaussures de rando' }, { icon: 'droplet', label: 'Eau (1,5 L)' }, { icon: 'backpack', label: 'Sac 25 L' }, { icon: 'shirt', label: 'Veste imperméable' }], privacyFr: 'Réservée aux membres du club' },
  { id: 'outing-full', clubId: 'club-vanoise', nameFr: 'Lac des Vaches au lever du jour', dateFr: 'Dim. 19 juil.', day: 19, timeFr: '6 h 00', meetFr: 'Parking des Fontanettes (Pralognan)', activityFr: 'Randonnée', levelFr: 'Facile',
    km: 3.4, gain: 360, capacity: 10, base: 10, organizerId: 'u-lea', kind: 'lake', src: './imagery/vanoise-lac.jpg', noteFr: 'Sortie courte, groupe limité à 10 pour préserver le site.',
    gearFr: [{ icon: 'footprints', label: 'Chaussures de rando' }, { icon: 'droplet', label: 'Eau (1 L)' }, { icon: 'shirt', label: 'Veste imperméable' }], privacyFr: 'Réservée aux membres du club' },
  { id: 'outing-bivouac', clubId: 'club-vanoise', nameFr: 'Nuit au Refuge du Col de la Vanoise', dateFr: '25–26 juil.', day: 25, endDay: 26, timeFr: '8 h 00', meetFr: 'Les Barmettes (Pralognan)', activityFr: 'Randonnée', levelFr: 'Intermédiaire',
    km: 9.8, gain: 1090, capacity: 12, base: 8, organizerId: 'u-lea', kind: 'mountain', noteFr: 'Montée au refuge (2 516 m), nuit en dortoir, retour le lendemain. Réservation du refuge requise.',
    gearFr: [{ icon: 'backpack', label: 'Sac 45 L' }, { icon: 'bed', label: 'Drap de sac' }, { icon: 'droplet', label: 'Eau (2 L)' }, { icon: 'shirt', label: 'Couches chaudes' }], privacyFr: 'Réservée aux membres du club' },
  { id: 'outing-semnoz', clubId: 'club-trail-annecy', nameFr: 'Trail du Semnoz', dateFr: 'Dim. 12 juil.', day: 12, timeFr: '8 h 30', meetFr: 'Parking du Crêt de Châtillon (Annecy)', activityFr: 'Trail', levelFr: 'Intermédiaire',
    km: 14, gain: 700, capacity: 15, base: 6, organizerId: 'u-tony', kind: 'forest', noteFr: 'Allure conversationnelle, regroupements à chaque col.',
    gearFr: [{ icon: 'droplet', label: 'Flasques (1 L)' }, { icon: 'shirt', label: 'Coupe-vent' }, { icon: 'flame', label: 'En-cas' }], privacyFr: 'Ouverte à tous' },
];
export const outingById = (id: string, extra: Outing[] = []) => [...OUTINGS, ...extra].find((o) => o.id === id);
export const clubById = (id: string, extra: Club[] = []) => [...CLUBS, ...extra].find((c) => c.id === id);

/** Voyage de référence : 12-14 juillet. */
export const TRIP_DAYS = [12, 13, 14];

export interface Req { userId: string; status: 'pending' | 'approved' | 'refused' | 'waitlisted' }
export interface Invite { id: string; outingId: string; fromId: string; status: 'pending' | 'accepted' | 'declined' }
export const LAKES = [
  { id: 'l-annecy', nameFr: 'Lac d’Annecy', sub: '12 juin' }, { id: 'l-rosiere', nameFr: 'Lac de la Rosière', sub: '21 juin' }, { id: 'l-blanc', nameFr: 'Lac Blanc', sub: '28 juin' },
  { id: 'l-merlet', nameFr: 'Lac du Merlet', sub: '1 820 m' }, { id: 'l-vanoise', nameFr: 'Lac de la Vanoise', sub: '2 210 m' },
];
export const CHALLENGE_PTS = 500;
export const MY_BASE_PTS = 3420;
export const BOARD: { id: string; pts: number }[] = [
  { id: 'u-claire', pts: 6480 }, { id: 'u-hugo', pts: 5920 }, { id: 'u-lea', pts: 4980 }, { id: 'u-mathieu', pts: 3760 }, { id: 'u-tony', pts: MY_BASE_PTS }, { id: 'u-elise', pts: 3110 }, { id: 'u-marc', pts: 2900 },
];

export interface ClubsSlice {
  sim: 'ready' | 'loading' | 'error';
  created: Club[]; createdOutings: Outing[];
  baseOverride: Record<string, number>;
  reqs: Record<string, Req[]>;
  approved: Record<string, string[]>;
  clubReq: string[];
  invites: Invite[];
  actor: Record<string, string>;
  challenge: { done: string[]; credited: boolean };
  board: { empty: boolean };
  partner: { message: string; activity: string; region: string; avail: string[]; selected: string[]; state: 'draft' | 'sent' | 'queued' };
  calTab: 'next' | 'mine' | 'inv';
  seq: number;
}
export const initialClubs = (): ClubsSlice => ({
  sim: 'ready', created: [], createdOutings: [], baseOverride: {},
  reqs: { 'outing-lacblanc': [{ userId: 'u-hugo', status: 'pending' }, { userId: 'u-marc', status: 'pending' }, { userId: 'u-anais', status: 'pending' }] },
  approved: {}, clubReq: [],
  invites: [{ id: 'inv-1', outingId: 'outing-bivouac', fromId: 'u-lea', status: 'pending' }, { id: 'inv-2', outingId: 'outing-semnoz', fromId: 'u-claire', status: 'pending' }],
  actor: {}, challenge: { done: ['l-annecy', 'l-rosiere', 'l-blanc'], credited: false }, board: { empty: false },
  partner: { message: '', activity: 'hiking', region: 'Alpes', avail: [], selected: [], state: 'draft' }, calTab: 'next', seq: 1,
});
export const useClubs = createSlice('clubs', initialClubs());

export const demoSet = (f: Parameters<ReturnType<typeof useDemo.getState>['set']>[0]) => useDemo.getState().set(f);

/** Inscrits (hors vous) + vous si inscrit. */
export function enrolledCount(o: Outing, sl: Pick<ClubsSlice, 'approved' | 'baseOverride'>, mine: string) {
  return (sl.baseOverride[o.id] ?? o.base) + (sl.approved[o.id]?.length ?? 0) + (mine === 'enrolled' ? 1 : 0);
}
export const nameShort = (id: string) => { const p = PEOPLE[id]; if (!p) return 'Membre'; const [a, ...r] = p.nameFr.split(' '); return r.length ? `${a} ${r[r.length - 1][0]}.` : a; };
export const challengeDone = (c: ClubsSlice['challenge']) => c.done.length >= LAKES.length;
export const myPoints = (c: ClubsSlice['challenge']) => MY_BASE_PTS + (c.credited ? CHALLENGE_PTS : 0);
export const FR_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Adhésion : liste « joined » du store OU rôle d'organisateur. `members` exclut vous. */
export const isMember = (id: string, c: { joined: string[]; role: Record<string, string> }) => c.joined.includes(id) || c.role[id] === 'organisateur';
export const membersOf = (club: Club, c: { joined: string[]; role: Record<string, string> }) => club.members + (isMember(club.id, c) ? 1 : 0);
