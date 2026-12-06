/**
 * Store de démonstration (zustand). Données DÉTERMINISTES : `reset()` remet exactement l'état initial.
 * Aucune persistance serveur, aucun appel réseau métier. Les « envois » sont simulés par des timers locaux.
 */
import { create } from 'zustand';
import { resetSlices } from './slices';
import {
  step, OUTING, BOOKING, PUBLISH, DOWNLOAD, PERMISSION, COMPAS, ENROLL, ORDER, MESSAGE,
  type OutingState, type OutingEvent, type BookingState, type BookingEvent, type PublishState, type PublishEvent,
  type DownloadState, type DownloadEvent, type PermissionState, type PermissionEvent, type CompasState, type CompasEvent,
  type EnrollState, type EnrollEvent, type OrderState, type OrderEvent, type MessageState, type MessageEvent,
} from './machines';

export type Net = 'online' | 'slow' | 'offline';
export type Tiles = 'ok' | 'failed';
export type Session = 'signedIn' | 'guest' | 'expired';
export type SyncState = 'idle' | 'pending' | 'conflict';
export type Platform = 'ios' | 'android' | 'web';
export type DeviceSize = 'compact' | 'regular' | 'large' | 'tablet' | 'desktop';

export interface Prefs {
  platform: Platform;
  device: DeviceSize;
  contrast: 'normal' | 'more';
  transparency: 'normal' | 'reduced';
  motion: 'normal' | 'reduced';
  textScale: 100 | 115 | 130 | 160;
  level: 'beginner' | 'expert';
  longContent: boolean;
  units: 'metric' | 'imperial';
  showFrame: boolean;
}

export interface Toast { id: number; tone: 'success' | 'info' | 'warning' | 'danger'; textFr: string; actionFr?: string; action?: () => void }

export interface KitItem { id: string; labelFr: string; category: string; weightG: number; checked: boolean; required: boolean; taxonomyId: string; noteFr?: string; owner?: 'moi' | 'groupe' }

export interface Post {
  id: string; authorId: string; textFr: string; createdFr: string; outingId?: string; media: number; likes: number; liked: boolean;
  comments: { id: string; authorId: string; textFr: string; createdFr: string; state?: 'sending' | 'failed' | 'sent' }[];
  state: PublishState; visibility: 'public' | 'amis' | 'club'; hidden?: boolean; reported?: boolean; moderation?: 'none' | 'pending' | 'removed';
}

export interface ChatMessage { id: string; threadId: string; authorId: string; textFr: string; atFr: string; state: MessageState; attachment?: { kind: 'place' | 'gpx' | 'photo'; labelFr: string } }

export interface DemoState {
  env: { net: Net; tiles: Tiles; session: Session; sync: SyncState; gpsSignal: 'good' | 'weak' | 'none'; battery: number; keyboard: number };
  perms: { location: PermissionState; camera: PermissionState; notifications: PermissionState; motion: PermissionState };
  prefs: Prefs;
  activityId: string;
  onboardingStep: number;
  explorer: { view: 'map' | 'list'; query: string; filters: Record<string, boolean>; selectedRouteId: string | null; selectedSegmentId: string | null; selectedPoiId: string | null; favorites: string[]; compare: string[]; difficulty: 'all' | 'easy' | 'medium' | 'hard'; maxHours: number };
  compas: { state: CompasState; brief: { whereFr: string; days: number; carFree: boolean; budgetEur: number; level: 'facile' | 'modéré' | 'soutenu'; withFr: string; envieFr: string }; chosen: string | null; editsFr: string[] };
  kit: { items: KitItem[]; confirmed: boolean };
  booking: { state: BookingState; refuge: string; nights: number; people: number; priceEur: number; holdExpiresMin: number; paymentFailOnce: boolean; ref?: string };
  downloads: Record<string, { state: DownloadState; progress: number; sizeMo: number; labelFr: string; updatedFr?: string }>;
  outing: { state: OutingState; startedFr?: string; distanceKm: number; elapsedMin: number; progress: number; offRouteM: number; waypoints: number; startedOffline: boolean };
  posts: Post[];
  draft: { textFr: string; withOuting: boolean; media: number; visibility: Post['visibility']; state: PublishState; restoredFromCrash: boolean };
  outbox: { id: string; kind: 'post' | 'message' | 'report'; labelFr: string; sizeMo: number }[];
  follows: string[];
  clubs: { joined: string[]; enroll: Record<string, EnrollState>; role: Record<string, 'membre' | 'organisateur' | 'modérateur'> };
  messages: ChatMessage[];
  cart: { lines: { productId: string; qty: number; variantFr: string }[]; order: OrderState; promoFr?: string; failOnce: boolean; orderRef?: string };
  marketplace: { listingState: 'none' | 'draft' | 'published'; rentals: Record<string, 'none' | 'requested' | 'accepted' | 'declined'> };
  expenses: { id: string; labelFr: string; amountEur: number; paidBy: string; split: string[] }[];
  notifications: { id: string; kind: string; textFr: string; atFr: string; read: boolean; target: string }[];
  observations: { id: string; speciesFr: string; confidence: number; status: 'unconfirmed' | 'confirmed' | 'rejected'; atFr: string }[];
  points: number;
  devices: Record<string, 'disconnected' | 'pairing' | 'connected' | 'error'>;
  privacy: { profilePublic: boolean; liveShare: boolean; liveShareWith: string[]; exclusionZoneM: number; healthAi: boolean };
  toasts: Toast[];
  log: string[];
}

const USER = 'u-tony';

export const INITIAL: DemoState = {
  env: { net: 'online', tiles: 'ok', session: 'signedIn', sync: 'idle', gpsSignal: 'good', battery: 82, keyboard: 0 },
  perms: { location: 'notAsked', camera: 'notAsked', notifications: 'notAsked', motion: 'granted' },
  prefs: { platform: 'ios', device: 'regular', contrast: 'normal', transparency: 'normal', motion: 'normal', textScale: 100, level: 'beginner', longContent: false, units: 'metric', showFrame: true },
  activityId: 'hiking',
  onboardingStep: 0,
  explorer: { view: 'map', query: '', filters: {}, selectedRouteId: null, selectedSegmentId: null, selectedPoiId: null, favorites: ['vanoise-col'], compare: [], difficulty: 'all', maxHours: 8 },
  compas: { state: 'brief', brief: { whereFr: 'Vanoise, au départ de Pralognan', days: 2, carFree: true, budgetEur: 160, level: 'modéré', withFr: '2 adultes', envieFr: 'Lacs d’altitude, nuit en refuge' }, chosen: null, editsFr: [] },
  kit: {
    confirmed: false,
    items: [
      { id: 'k1', labelFr: 'Chaussures de randonnée tige haute', category: 'Chaussures', weightG: 1250, checked: true, required: true, taxonomyId: 'chaussures_randonnee_tige_haute' },
      { id: 'k2', labelFr: 'Sac à dos 30 L', category: 'Portage', weightG: 1100, checked: true, required: true, taxonomyId: 'sac_dos_randonnee_journee' },
      { id: 'k3', labelFr: 'Veste imperméable', category: 'Vêtements', weightG: 380, checked: false, required: true, taxonomyId: 'veste_impermeable_hardshell', noteFr: 'Orages possibles l’après-midi (prévision, non confirmée)' },
      { id: 'k4', labelFr: 'Couche chaude (doudoune)', category: 'Vêtements', weightG: 320, checked: false, required: true, taxonomyId: 'doudoune_synthetique' },
      { id: 'k5', labelFr: 'Gourdes 1,5 L', category: 'Eau', weightG: 180, checked: true, required: true, taxonomyId: 'gourde_souple' },
      { id: 'k6', labelFr: 'Pastilles de purification', category: 'Eau', weightG: 20, checked: false, required: false, taxonomyId: 'pastilles_purification_eau', noteFr: 'Source au km 3,4 : eau à traiter' },
      { id: 'k7', labelFr: 'Trousse de secours', category: 'Premiers secours', weightG: 260, checked: false, required: true, taxonomyId: 'trousse_secours_randonnee' },
      { id: 'k8', labelFr: 'Lampe frontale', category: 'Électronique', weightG: 90, checked: true, required: true, taxonomyId: 'lampe_frontale' },
      { id: 'k9', labelFr: 'Batterie externe 10 000 mAh', category: 'Électronique', weightG: 210, checked: false, required: false, taxonomyId: 'batterie_externe' },
      { id: 'k10', labelFr: 'Drap de sac (obligatoire en refuge)', category: 'Couchage', weightG: 160, checked: false, required: true, taxonomyId: 'drap_sac_couchage', noteFr: 'Exigé par le refuge (info gardien, démo)' },
      { id: 'k11', labelFr: 'Crème solaire et lunettes cat. 3', category: 'Soins', weightG: 140, checked: true, required: true, taxonomyId: 'lunettes_soleil_cat3' },
      { id: 'k12', labelFr: 'Bâtons de marche', category: 'Accessoires', weightG: 480, checked: false, required: false, taxonomyId: 'batons_randonnee' },
    ],
  },
  booking: { state: 'none', refuge: 'Refuge du Col de la Vanoise', nights: 1, people: 2, priceEur: 124, holdExpiresMin: 15, paymentFailOnce: true },
  downloads: {
    vanoise: { state: 'notDownloaded', progress: 0, sizeMo: 328, labelFr: 'Vanoise — cartes, sentiers, refuges' },
    beaufortain: { state: 'installed', progress: 100, sizeMo: 184, labelFr: 'Beaufortain', updatedFr: 'Mis à jour il y a 12 j' },
    chartreuse: { state: 'outdated', progress: 100, sizeMo: 201, labelFr: 'Chartreuse', updatedFr: 'Version de mars — à actualiser' },
  },
  outing: { state: 'idle', distanceKm: 0, elapsedMin: 0, progress: 0, offRouteM: 0, waypoints: 0, startedOffline: false },
  posts: [
    { id: 'post-1', authorId: 'u-claire', textFr: 'Premier bivouac de la saison au-dessus du lac de Roselend. Le vent est tombé vers 21 h, ciel incroyable. Réservation du refuge indispensable en juillet, on s’est fait refouler au premier.', createdFr: 'il y a 2 h', media: 3, likes: 48, liked: false, comments: [{ id: 'c1', authorId: 'u-hugo', textFr: 'Tu avais pris quel itinéraire pour monter ?', createdFr: 'il y a 1 h' }], state: 'published', visibility: 'public' },
    { id: 'post-2', authorId: 'u-lea', textFr: 'Sortie club demain : 8 places restantes pour le Lac Blanc. Départ 7 h 30 de la Flégère.', createdFr: 'il y a 5 h', media: 1, likes: 12, liked: true, comments: [], state: 'published', visibility: 'club' },
    { id: 'post-3', authorId: 'u-mathieu', textFr: 'Attention : le pont du torrent sous les Barmettes a été emporté (photo ci-dessous). Passage à gué possible mais délicat après la pluie.', createdFr: 'hier', media: 1, likes: 87, liked: false, comments: [{ id: 'c2', authorId: 'u-elise', textFr: 'Merci ! Signalé aussi à la mairie ?', createdFr: 'hier' }], state: 'published', visibility: 'public' },
  ],
  draft: { textFr: '', withOuting: true, media: 0, visibility: 'public', state: 'draft', restoredFromCrash: false },
  outbox: [],
  follows: ['u-claire', 'u-lea'],
  clubs: { joined: ['club-vanoise'], enroll: { 'outing-lacblanc': 'open', 'outing-full': 'full' }, role: { 'club-vanoise': 'membre', 'club-trail-annecy': 'organisateur' } },
  messages: [
    { id: 'm1', threadId: 't-alpes', authorId: 'u-claire', textFr: 'On part toujours samedi ? Le train de 7 h 12 est confirmé de mon côté.', atFr: '09:12', state: 'read' },
    { id: 'm2', threadId: 't-alpes', authorId: USER, textFr: 'Oui ! Je bloque le refuge ce soir.', atFr: '09:20', state: 'read' },
    { id: 'm3', threadId: 't-alpes', authorId: 'u-hugo', textFr: 'Je prends le réchaud et la cartouche.', atFr: '09:41', state: 'delivered' },
    { id: 'm4', threadId: 't-lea', authorId: 'u-lea', textFr: 'Tu me prêtes ta frontale pour jeudi ?', atFr: 'Hier', state: 'read' },
  ],
  cart: { lines: [{ productId: 'pr-sac', qty: 1, variantFr: '30 L · Sauge' }], order: 'cart', failOnce: true },
  marketplace: { listingState: 'none', rentals: {} },
  expenses: [
    { id: 'e1', labelFr: 'Billets de train Paris → Moûtiers', amountEur: 96, paidBy: USER, split: [USER, 'u-claire'] },
    { id: 'e2', labelFr: 'Courses bivouac', amountEur: 34.6, paidBy: 'u-claire', split: [USER, 'u-claire'] },
  ],
  notifications: [
    { id: 'n1', kind: 'club', textFr: 'Léa a publié une sortie : Lac Blanc, samedi 7 h 30', atFr: 'il y a 1 h', read: false, target: 'club-outing' },
    { id: 'n2', kind: 'safety', textFr: 'Vigilance orages (prévision Météo-France, démo) sur la Vanoise samedi après-midi', atFr: 'il y a 3 h', read: false, target: 'weather-alert' },
    { id: 'n3', kind: 'social', textFr: 'Hugo a commenté votre publication', atFr: 'hier', read: true, target: 'post-detail' },
  ],
  observations: [{ id: 'o1', speciesFr: 'Edelweiss (Leontopodium nivale)', confidence: 0.58, status: 'unconfirmed', atFr: 'Hier, 14:02' }],
  points: 3420,
  devices: { watch: 'connected', hr: 'disconnected', baro: 'disconnected' },
  privacy: { profilePublic: true, liveShare: false, liveShareWith: ['u-claire'], exclusionZoneM: 400, healthAi: false },
  toasts: [],
  log: [],
};

let toastSeq = 1;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

interface Actions {
  set: (fn: (s: DemoState) => void) => void;
  reset: () => void;
  setEnv: (patch: Partial<DemoState['env']>) => void;
  setPrefs: (patch: Partial<Prefs>) => void;
  setActivity: (id: string) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  outingEv: (e: OutingEvent) => boolean;
  bookingEv: (e: BookingEvent) => boolean;
  publish: (e: PublishEvent) => boolean;
  download: (zone: string, e: DownloadEvent) => boolean;
  permission: (k: keyof DemoState['perms'], e: PermissionEvent) => boolean;
  compasEv: (e: CompasEvent) => boolean;
  enroll: (outingId: string, e: EnrollEvent) => boolean;
  order: (e: OrderEvent) => boolean;
  message: (id: string, e: MessageEvent) => boolean;
  /** Retour réseau : publie réellement les envois en file (queuedOffline → uploading → published). Refusé hors ligne. */
  flushOutbox: () => boolean;
}

export const useDemo = create<DemoState & Actions>()((setState, get) => {
  const mut = (fn: (s: DemoState) => void) => setState((prev) => { const next = clone(prev) as DemoState & Actions; fn(next); return next; });
  const machine = <S extends string, E extends string>(table: any, read: (s: DemoState) => S, write: (s: DemoState, v: S) => void, e: E, label: string) => {
    const cur = read(get());
    const nxt = step(table, cur, e) as S;
    if (nxt === cur) { mut((s) => { s.log.unshift(`✗ ${label} ${cur} —${e}→ refusé`); }); return false; }
    mut((s) => { write(s, nxt); s.log.unshift(`${label} ${cur} —${e}→ ${nxt}`); s.log = s.log.slice(0, 60); });
    return true;
  };
  return {
    ...clone(INITIAL),
    set: mut,
    reset: () => { setState({ ...clone(INITIAL) } as any); resetSlices(); },
    setEnv: (patch) => {
      const wasOffline = get().env.net === 'offline';
      mut((s) => { Object.assign(s.env, patch); });
      if (wasOffline && patch.net && patch.net !== 'offline' && get().outbox.length) setTimeout(() => get().flushOutbox(), 700);
    },
    flushOutbox: () => {
      if (get().env.net === 'offline') { mut((s) => { s.log.unshift('✗ outbox flush refusé (hors ligne)'); }); return false; }
      const n = get().outbox.length;
      if (!n) return false;
      mut((s) => {
        for (const p of s.posts) if (p.state === 'queuedOffline') {
          const up = step(PUBLISH, p.state, 'NETWORK_BACK') as PublishState; p.state = step(PUBLISH, up, 'UPLOAD_OK') as PublishState;
          s.log.unshift(`publish ${p.id} queuedOffline —NETWORK_BACK→ ${up} —UPLOAD_OK→ ${p.state}`);
        }
        if (s.draft.state === 'queuedOffline') s.draft.state = 'published';
        s.outbox = [];
      });
      get().toast({ tone: 'success', textFr: `${n} envoi${n > 1 ? 's' : ''} publié${n > 1 ? 's' : ''} au retour du réseau` });
      return true;
    },
    setPrefs: (patch) => mut((s) => { Object.assign(s.prefs, patch); }),
    setActivity: (id) => mut((s) => { s.activityId = id; s.explorer.filters = {}; s.explorer.selectedRouteId = null; s.explorer.selectedSegmentId = null; }),
    toast: (t) => { const id = toastSeq++; mut((s) => { s.toasts = [...s.toasts.slice(-2), { ...t, id }]; }); setTimeout(() => get().dismissToast(id), 4200); },
    dismissToast: (id) => mut((s) => { s.toasts = s.toasts.filter((t) => t.id !== id); }),
    outingEv: (e) => machine(OUTING, (s) => s.outing.state, (s, v) => { s.outing.state = v; }, e, 'outing'),
    bookingEv: (e) => machine(BOOKING, (s) => s.booking.state, (s, v) => { s.booking.state = v; }, e, 'booking'),
    publish: (e) => machine(PUBLISH, (s) => s.draft.state, (s, v) => { s.draft.state = v; }, e, 'publish'),
    download: (zone, e) => machine(DOWNLOAD, (s) => s.downloads[zone].state, (s, v) => { s.downloads[zone].state = v; }, e, `download:${zone}`),
    permission: (k, e) => machine(PERMISSION, (s) => s.perms[k], (s, v) => { s.perms[k] = v; }, e, `perm:${k}`),
    compasEv: (e) => machine(COMPAS, (s) => s.compas.state, (s, v) => { s.compas.state = v; }, e, 'compas'),
    enroll: (id, e) => machine(ENROLL, (s) => s.clubs.enroll[id] ?? 'open', (s, v) => { s.clubs.enroll[id] = v; }, e, `enroll:${id}`),
    order: (e) => machine(ORDER, (s) => s.cart.order, (s, v) => { s.cart.order = v; }, e, 'order'),
    message: (id, e) => machine(MESSAGE, (s) => s.messages.find((m) => m.id === id)?.state ?? 'composing', (s, v) => { const m = s.messages.find((x) => x.id === id); if (m) m.state = v; }, e, `message:${id}`),
  };
});

export const ME = USER;
export const demo = () => useDemo.getState();
