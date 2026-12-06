/**
 * Domaine « safety » : tranche d'état + machines locales + données déterministes (prévision Open-Meteo de démo, alertes, signalements).
 * Aucun appel réseau, aucune horloge réelle : l'heure de démo avance par compteurs (CLOCK).
 */
import { createSlice } from '../../core/slices';
import { transition } from '../../core/transition';
import { useDemo, ME } from '../../core/store';
import type { Transition } from '../../core/machines';

export type Load = 'ok' | 'loading' | 'error';
export type Range = 'today' | 'tomorrow' | 'three';
export type SafetyTab = 'synthese' | 'restrictions' | 'risques' | 'infos';

/* ---------- Partage de position (machine locale) ---------- */
export type ShareState = 'off' | 'active' | 'stopped';
export type ShareEvent = 'START' | 'STOP';
export const SHARE: Transition<ShareState, ShareEvent> = {
  off: { START: 'active' },
  active: { STOP: 'stopped' },
  stopped: { START: 'active' },
};

/* ---------- Signalement terrain (machine locale) ---------- */
export type ReportState = 'draft' | 'observed' | 'queued' | 'removed';
export type ReportEvent = 'SUBMIT_ONLINE' | 'SUBMIT_OFFLINE' | 'SENT' | 'CANCEL';
export const REPORT: Transition<ReportState, ReportEvent> = {
  draft: { SUBMIT_ONLINE: 'observed', SUBMIT_OFFLINE: 'queued' },
  queued: { SENT: 'observed', CANCEL: 'removed' },
};

/* ---------- Chargement (alertes / prévision / conditions) ---------- */
export type LoadEvent = 'RETRY' | 'OK' | 'FAIL';
export const LOAD: Transition<Load, LoadEvent> = { error: { RETRY: 'loading' }, loading: { OK: 'ok', FAIL: 'error' } };

export interface Report { id: string; kind: ReportKind; placeFr: string; textFr: string; atFr: string; byId: string; state: Exclude<ReportState, 'draft' | 'removed'>; outboxId?: string }
export type ReportKind = 'pont' | 'sentier' | 'eau' | 'parking' | 'meteo' | 'danger';
export const REPORT_KINDS: { id: ReportKind; labelFr: string; icon: string }[] = [
  { id: 'pont', labelFr: 'Pont ou passage', icon: 'route' }, { id: 'sentier', labelFr: 'État du sentier', icon: 'footprints' },
  { id: 'eau', labelFr: 'Point d’eau', icon: 'droplet' }, { id: 'parking', labelFr: 'Parking', icon: 'square-parking' },
  { id: 'meteo', labelFr: 'Météo sur place', icon: 'cloud-sun' }, { id: 'danger', labelFr: 'Danger', icon: 'triangle-alert' },
];
export const REPORT_PLACES = ['Pont des Barmettes', 'Sentier vers le Col de la Vanoise', 'Parking des Fontanettes', 'Refuge du Col de la Vanoise (2 516 m)'];

const SEED_REPORTS: Report[] = [
  { id: 'r-pont', kind: 'pont', placeFr: 'Pont des Barmettes', textFr: 'Pont du torrent emporté. Passage à gué possible mais délicat après la pluie.', atFr: 'hier, 17:40', byId: 'u-mathieu', state: 'observed' },
  { id: 'r-parking', kind: 'parking', placeFr: 'Parking des Fontanettes', textFr: 'Complet vers 8 h 45, des voitures se garent le long de la route.', atFr: 'il y a 3 j', byId: 'u-claire', state: 'observed' },
  { id: 'r-eau', kind: 'eau', placeFr: 'Source au km 3,4', textFr: 'Débit faible. Eau à traiter avant de boire.', atFr: 'il y a 9 j', byId: 'u-lea', state: 'observed' },
];

/** Horloge de démo (jamais l'heure réelle) : base 09:52, +3 min par action. */
export const clock = (n: number) => { const t = 9 * 60 + 52 + n * 3; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
export const FETCH_TIMES = ['09:48', '09:57', '10:06', '10:15', '10:24'];

export const useSafety = createSlice('safety', {
  loads: { forecast: 'ok' as Load, alerts: 'ok' as Load, conditions: 'ok' as Load },
  range: 'today' as Range, hourIdx: 2, refreshN: 0,
  tab: 'synthese' as SafetyTab, noAlerts: false,
  alertAck: false, alertExpired: false, tipsDone: [] as string[],
  share: { state: 'off' as ShareState, contacts: ['u-claire', 'u-mathieu', 'u-lea'] as string[], durationH: 72, startedFr: '', lastSentFr: '', sendN: 0 },
  reports: SEED_REPORTS, reportSeq: 0,
  callExplained: false,
});

const S = () => useSafety.getState();
const net = () => useDemo.getState().env.net;
const toast = (tone: 'success' | 'info' | 'warning' | 'danger', textFr: string) => useDemo.getState().toast({ tone, textFr });

/** Relance un chargement échoué : refusé hors ligne (aucun faux succès). */
export function retryLoad(key: 'forecast' | 'alerts' | 'conditions') {
  if (net() === 'offline') { toast('warning', 'Hors ligne : impossible de recharger. Dernières données conservées.'); return false; }
  const nxt = transition(LOAD, S().loads[key], 'RETRY', `safety:${key}`);
  if (!nxt) return false;
  S().set((d) => { d.loads[key] = nxt; });
  setTimeout(() => { const ok = transition(LOAD, S().loads[key], 'OK', `safety:${key}`); if (ok) S().set((d) => { d.loads[key] = ok; }); }, 900);
  return true;
}

/** Actualise la prévision : refusé hors ligne, l'horodatage ne change que si la récupération a (simulée) réussi. */
export function refreshForecast() {
  if (net() === 'offline') { toast('warning', 'Hors ligne : la prévision affichée reste celle reçue à ' + FETCH_TIMES[S().refreshN] + '.'); return false; }
  S().set((d) => { d.refreshN = Math.min(d.refreshN + 1, FETCH_TIMES.length - 1); });
  toast('info', 'Prévision actualisée (démo) : ' + FETCH_TIMES[S().refreshN]);
  return true;
}

export function startShare(): boolean {
  const s = S();
  const p = useDemo.getState();
  if (s.share.contacts.length === 0) { toast('warning', 'Choisissez au moins un contact.'); return false; }
  if (p.perms.location !== 'granted') { toast('warning', 'La position doit d’abord être autorisée.'); return false; }
  if (p.env.net === 'offline') { toast('warning', 'Hors ligne : le partage ne peut pas démarrer sans réseau.'); return false; }
  const nxt = transition(SHARE, s.share.state, 'START', 'safety:share');
  if (!nxt) return false;
  useSafety.getState().set((d) => { d.share.state = nxt; d.share.startedFr = clock(0); d.share.lastSentFr = clock(0); d.share.sendN = 0; });
  p.set((d) => { d.privacy.liveShare = true; d.privacy.liveShareWith = [...useSafety.getState().share.contacts]; });
  toast('success', `Partage simulé démarré avec ${s.share.contacts.length} contact(s). Aucun message réel n’est envoyé.`);
  return true;
}
export function stopShare(): boolean {
  const nxt = transition(SHARE, S().share.state, 'STOP', 'safety:share');
  if (!nxt) return false;
  S().set((d) => { d.share.state = nxt; });
  useDemo.getState().set((d) => { d.privacy.liveShare = false; });
  toast('info', 'Partage arrêté. Vos contacts ne reçoivent plus votre position.');
  return true;
}
export function sendPositionNow(): boolean {
  if (S().share.state !== 'active') return false;
  if (net() === 'offline') { toast('warning', 'Hors ligne : la position n’a pas pu être envoyée. Dernier envoi : ' + S().share.lastSentFr + '.'); return false; }
  S().set((d) => { d.share.sendN += 1; d.share.lastSentFr = clock(d.share.sendN); });
  return true;
}

export type ReportDraft = { kind: ReportKind | null; placeFr: string; textFr: string };
/** Ajoute un signalement. Refusé si incomplet. En ligne : « observé » horodaté. Hors ligne : mis en file (s.outbox), « en attente d'envoi ». */
export function submitReport(draft: ReportDraft): { ok: boolean; error?: string } {
  if (!draft.kind) return { ok: false, error: 'Choisissez le type de signalement.' };
  if (!draft.placeFr) return { ok: false, error: 'Indiquez le lieu.' };
  if (draft.textFr.trim().length < 8) return { ok: false, error: 'Décrivez ce que vous avez vu (8 caractères minimum).' };
  const offline = net() === 'offline';
  const nxt = transition(REPORT, 'draft', offline ? 'SUBMIT_OFFLINE' : 'SUBMIT_ONLINE', 'safety:report');
  if (!nxt || (nxt !== 'observed' && nxt !== 'queued')) return { ok: false, error: 'Envoi impossible.' };
  const seq = S().reportSeq + 1;
  const id = `r-new-${seq}`, outboxId = `ob-rep-${seq}`;
  const atFr = `aujourd’hui, ${clock(seq + 1)}`;
  S().set((d) => { d.reportSeq = seq; d.reports.unshift({ id, kind: draft.kind!, placeFr: draft.placeFr, textFr: draft.textFr.trim(), atFr, byId: ME, state: nxt, outboxId: nxt === 'queued' ? outboxId : undefined }); });
  if (nxt === 'queued') useDemo.getState().set((d) => { d.outbox.push({ id: outboxId, kind: 'report', labelFr: `Signalement : ${draft.placeFr}`, sizeMo: 0.1 }); });
  toast(nxt === 'observed' ? 'success' : 'info', nxt === 'observed' ? 'Signalement ajouté : observé, horodaté ' + atFr.replace('aujourd’hui, ', '') + '.' : 'Hors ligne : signalement mis en file d’envoi.');
  return { ok: true };
}
/** Retire un signalement encore en file (avant envoi). */
export function cancelQueuedReport(id: string): boolean {
  const r = S().reports.find((x) => x.id === id);
  if (!r || r.state !== 'queued') return false;
  if (!transition(REPORT, 'queued', 'CANCEL', 'safety:report')) return false;
  S().set((d) => { d.reports = d.reports.filter((x) => x.id !== id); });
  useDemo.getState().set((d) => { d.outbox = d.outbox.filter((o) => o.id !== r.outboxId); });
  return true;
}
/** Un signalement en file devient « observé » (envoyé) dès que l'outbox global ne le contient plus. */
export const effectiveState = (r: Report, outboxIds: string[]): 'observed' | 'queued' => (r.state === 'queued' && r.outboxId && outboxIds.includes(r.outboxId) ? 'queued' : 'observed');

/* ---------- Préparation d'états (liens profonds) ---------- */
const demoSet = (f: Parameters<ReturnType<typeof useDemo.getState>['set']>[0]) => useDemo.getState().set(f);
export const safetySetups = {
  forecastTomorrow: () => S().set((d) => { d.range = 'tomorrow'; d.hourIdx = 3; }),
  forecastError: () => S().set((d) => { d.loads.forecast = 'error'; }),
  forecastLoading: () => S().set((d) => { d.loads.forecast = 'loading'; }),
  summaryRestrictions: () => S().set((d) => { d.tab = 'restrictions'; }),
  summaryRisks: () => S().set((d) => { d.tab = 'risques'; }),
  summaryInfos: () => S().set((d) => { d.tab = 'infos'; }),
  summaryLoading: () => S().set((d) => { d.loads.alerts = 'loading'; }),
  summaryError: () => S().set((d) => { d.loads.alerts = 'error'; }),
  summaryEmpty: () => S().set((d) => { d.noAlerts = true; }),
  alertAcked: () => { S().set((d) => { d.alertAck = true; d.tipsDone = ['t1', 't2']; }); },
  alertExpired: () => S().set((d) => { d.alertExpired = true; }),
  shareActive: () => { demoSet((d) => { d.perms.location = 'granted'; }); S().set((d) => { d.share.state = 'active'; d.share.startedFr = clock(0); d.share.lastSentFr = clock(0); }); demoSet((d) => { d.privacy.liveShare = true; d.privacy.liveShareWith = ['u-claire', 'u-mathieu', 'u-lea']; }); },
  shareStopped: () => S().set((d) => { d.share.state = 'stopped'; }),
  shareGranted: () => demoSet((d) => { d.perms.location = 'granted'; }),
  conditionsLoading: () => S().set((d) => { d.loads.conditions = 'loading'; }),
  conditionsError: () => S().set((d) => { d.loads.conditions = 'error'; }),
  reportsEmpty: () => S().set((d) => { d.reports = []; }),
  reportsQueued: () => {
    S().set((d) => { d.reportSeq = 1; d.reports.unshift({ id: 'r-new-1', kind: 'sentier', placeFr: 'Sentier vers le Col de la Vanoise', textFr: 'Névé résiduel sur le sentier après le replat, traces visibles mais glissantes.', atFr: 'aujourd’hui, 10:14', byId: ME, state: 'queued', outboxId: 'ob-rep-1' }); });
    demoSet((d) => { d.outbox.push({ id: 'ob-rep-1', kind: 'report', labelFr: 'Signalement : Sentier vers le Col de la Vanoise', sizeMo: 0.1 }); });
  },
  emergencyGranted: () => demoSet((d) => { d.perms.location = 'granted'; }),
  emergencyCalled: () => { demoSet((d) => { d.perms.location = 'granted'; }); S().set((d) => { d.callExplained = true; }); },
} satisfies Record<string, () => void>;
