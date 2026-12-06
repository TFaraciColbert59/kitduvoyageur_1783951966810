/**
 * Domaine « kit » — tranche d'état unique et fonctions pures (poids, remplissage, répartition, dates).
 * Source de vérité de TOUS les poids : les objets de l'inventaire sélectionnés + le gabarit de sac + les modules.
 * (Corrige l'incohérence des planches : 8,6 kg / 11,9 kg / 24,4 kg issus de trois calculs différents.)
 * Libellés de catégories = LKDV_GEAR_TAXONOMY (shortLabel), sans import.
 */
import { createSlice } from '../../core/slices';
import { transition } from '../../core/transition';
import type { Transition } from '../../core/machines';
import { useDemo } from '../../core/store';

export const TODAY = '2026-07-06'; // date de démo figée (déterministe)
export const ME = 'u-tony';
export const PARTICIPANTS = ['u-tony', 'u-claire', 'u-mathieu', 'u-lea', 'u-hugo'] as const;
/** Poids personnel déclaré (hors matériel partagé) par les autres participants : estimation, jamais un fait. */
export const DECLARED_BASE_G: Record<string, number> = { 'u-claire': 5200, 'u-mathieu': 5900, 'u-lea': 4800, 'u-hugo': 6100 };

export interface CatDef { id: string; label: string; icon: string }
export const CATS: CatDef[] = [
  { id: 'portage_bagagerie', label: 'Portage', icon: 'backpack' },
  { id: 'abri_bivouac', label: 'Abri', icon: 'tent' },
  { id: 'couchage_repos', label: 'Couchage', icon: 'bed' },
  { id: 'cuisine_feu', label: 'Cuisine', icon: 'flame' },
  { id: 'hydratation_eau', label: 'Hydratation', icon: 'droplet' },
  { id: 'vetements', label: 'Vêtements', icon: 'shirt' },
  { id: 'sante_premiers_secours', label: 'Santé', icon: 'cross' },
  { id: 'electronique_energie', label: 'Énergie', icon: 'zap' },
  { id: 'outils_reparation', label: 'Outils', icon: 'wrench' },
];
export const catLabel = (id: string) => CATS.find((c) => c.id === id)?.label ?? 'Divers';
export const catIcon = (id: string) => CATS.find((c) => c.id === id)?.icon ?? 'package';
export const SUB_LABEL: Record<string, string> = {
  port_sacs_dos: 'Sacs à dos techniques', abri_tentes: 'Tentes de bivouac', couch_sacs_quilts: 'Sacs de couchage & quilts', couch_matelas: 'Matelas & isolation sol',
  couch_confort_sommeil: 'Confort nocturne', cuis_rechauds: 'Réchauds & combustibles', cuis_vaisselle: 'Popotes & ustensiles', hydr_contenants: 'Gourdes & poches à eau',
  hydr_traitement: 'Filtration & purification', vet_couche_2_isolation: 'Couche 2 — isolation', vet_couche_3_protection: 'Couche 3 — protection intempéries',
  sant_plaies_trauma: 'Plaies, traumatologie', elec_eclairage: 'Éclairage', elec_energie_recharge: 'Batteries & recharge', out_coutellerie_multitools: 'Couteaux, multitools & bâtons', divers: 'Divers',
};

export type Zone = 'principal' | 'avant' | 'lateral' | 'rabat' | 'matelas' | 'ceinture';
export const ZONES: { id: Zone; label: string; module?: string }[] = [
  { id: 'principal', label: 'Compartiment principal' },
  { id: 'rabat', label: 'Rabat supérieur' },
  { id: 'avant', label: 'Poche avant', module: 'avant' },
  { id: 'lateral', label: 'Poche latérale', module: 'lateral' },
  { id: 'matelas', label: 'Porte-matelas', module: 'matelas' },
  { id: 'ceinture', label: 'Poche ceinture', module: 'ceinture' },
];
export const MODULES: { id: string; label: string; g: number; l: number; zone: Zone }[] = [
  { id: 'lateral', label: 'Poche latérale', g: 120, l: 3, zone: 'lateral' },
  { id: 'avant', label: 'Poche avant', g: 90, l: 2, zone: 'avant' },
  { id: 'matelas', label: 'Porte-matelas', g: 60, l: 0, zone: 'matelas' },
  { id: 'ceinture', label: 'Poche ceinture', g: 110, l: 2, zone: 'ceinture' },
];
export const PACK_SIZES = [15, 25, 45, 60, 80] as const;
export type PackL = (typeof PACK_SIZES)[number];
export const PACK_G: Record<PackL, number> = { 15: 600, 25: 900, 45: 1480, 60: 1900, 80: 2300 };
export const PACK_COLORS = [{ id: 'sauge', label: 'Vert sauge', hex: '#5B7352' }, { id: 'ardoise', label: 'Bleu ardoise', hex: '#5D738A' }, { id: 'sable', label: 'Sable', hex: '#BFA77A' }, { id: 'anthracite', label: 'Anthracite', hex: '#3E4642' }];

export type Wear = 'ok' | 'due' | 'retired';
export interface GearItem {
  id: string; labelFr: string; cat: string; sub: string; tid: string; weightG: number; volL: number; selected: boolean; shared: boolean;
  zone: Zone; wear: Wear; trackWear: boolean; intervalDays?: number; lastMaint?: string; nextMaint?: string; maintFr?: string;
  consumable?: { qty: number; max: number; unitFr: string; lowAt: number };
  history: { date: string; labelFr: string }[]; noteFr?: string; sourceFr: string;
}

const it = (p: Partial<GearItem> & Pick<GearItem, 'id' | 'labelFr' | 'cat' | 'sub' | 'tid' | 'weightG' | 'volL'>): GearItem => ({
  selected: true, shared: false, zone: 'principal', wear: 'ok', trackWear: false, history: [], sourceFr: 'Saisi par vous', ...p,
});
export const SEED_ITEMS: GearItem[] = [
  it({ id: 'g2', labelFr: 'Tente 2 places', cat: 'abri_bivouac', sub: 'abri_tentes', tid: 'tente_3_saisons_autoportante', weightG: 2600, volL: 6, shared: true, trackWear: true, intervalDays: 180, lastMaint: '2025-09-02', nextMaint: '2026-07-21', maintFr: 'Contrôle et réimperméabilisation', history: [{ date: '2025-09-02', labelFr: 'Contrôle des coutures' }] }),
  it({ id: 'g3', labelFr: 'Sac de couchage −5 °C', cat: 'couchage_repos', sub: 'couch_sacs_quilts', tid: 'sac_couchage_duvet', weightG: 1200, volL: 9 }),
  it({ id: 'g4', labelFr: 'Matelas isolant', cat: 'couchage_repos', sub: 'couch_matelas', tid: 'matelas_mousse_alveolee', weightG: 500, volL: 6, zone: 'matelas' }),
  it({ id: 'g5', labelFr: 'Réchaud compact', cat: 'cuisine_feu', sub: 'cuis_rechauds', tid: 'rechaud_gaz_compact', weightG: 400, volL: 1, shared: true }),
  it({ id: 'g6', labelFr: 'Popote 1 L', cat: 'cuisine_feu', sub: 'cuis_vaisselle', tid: 'popote_casserole_titane_alu', weightG: 300, volL: 1.5, shared: true }),
  it({ id: 'g7', labelFr: 'Cartouche de gaz 230 g', cat: 'cuisine_feu', sub: 'cuis_rechauds', tid: 'cartouche_gaz_butane_propane', weightG: 360, volL: 0.6, shared: true, consumable: { qty: 1, max: 3, unitFr: 'cartouche(s)', lowAt: 1 } }),
  it({ id: 'g8', labelFr: 'Gourdes 1,5 L', cat: 'hydratation_eau', sub: 'hydr_contenants', tid: 'gourde_souple', weightG: 180, volL: 0.5, zone: 'lateral' }),
  it({ id: 'g9', labelFr: 'Pastilles de purification', cat: 'hydratation_eau', sub: 'hydr_traitement', tid: 'pastilles_purification_eau', weightG: 20, volL: 0.05, zone: 'rabat', consumable: { qty: 24, max: 50, unitFr: 'pastille(s)', lowAt: 10 } }),
  it({ id: 'g10', labelFr: 'Veste imperméable', cat: 'vetements', sub: 'vet_couche_3_protection', tid: 'veste_impermeable_hardshell', weightG: 380, volL: 3, zone: 'rabat', trackWear: true, intervalDays: 120, lastMaint: '2026-03-14', nextMaint: '2026-07-12', maintFr: 'Lavage et réimperméabilisation', history: [{ date: '2026-03-14', labelFr: 'Lavage + imperméabilisant' }] }),
  it({ id: 'g11', labelFr: 'Doudoune synthétique', cat: 'vetements', sub: 'vet_couche_2_isolation', tid: 'doudoune_synthetique', weightG: 320, volL: 3 }),
  it({ id: 'g12', labelFr: 'Trousse de secours', cat: 'sante_premiers_secours', sub: 'sant_plaies_trauma', tid: 'trousse_secours_randonnee', weightG: 260, volL: 1, shared: true, zone: 'rabat' }),
  it({ id: 'g13', labelFr: 'Lampe frontale', cat: 'electronique_energie', sub: 'elec_eclairage', tid: 'lampe_frontale_rechargeable', weightG: 90, volL: 0.2, zone: 'ceinture' }),
  it({ id: 'g14', labelFr: 'Lampe de poche', cat: 'electronique_energie', sub: 'elec_eclairage', tid: 'lampe_frontale_rechargeable', weightG: 120, volL: 0.3, zone: 'ceinture' }),
  it({ id: 'g15', labelFr: 'Batterie externe 10 000 mAh', cat: 'electronique_energie', sub: 'elec_energie_recharge', tid: 'batterie_externe', weightG: 210, volL: 0.3, zone: 'avant' }),
  it({ id: 'g16', labelFr: 'Bâtons de marche', cat: 'outils_reparation', sub: 'out_coutellerie_multitools', tid: 'batons_marche_trekking', weightG: 480, volL: 2, selected: false }),
  it({ id: 'g17', labelFr: 'Drap de sac', cat: 'couchage_repos', sub: 'couch_confort_sommeil', tid: 'drap_de_sac_soie_thermique', weightG: 160, volL: 0.5, selected: false }),
];

/* ---------- Machines locales ---------- */
export type ScanState = 'idle' | 'scanning' | 'found' | 'notfound' | 'lookupOffline';
export type ScanEvent = 'START' | 'READ' | 'MISS' | 'NO_NET' | 'CANCEL';
export const SCAN: Transition<ScanState, ScanEvent> = {
  idle: { START: 'scanning' }, scanning: { READ: 'found', MISS: 'notfound', NO_NET: 'lookupOffline', CANCEL: 'idle' },
  found: { CANCEL: 'idle', START: 'scanning' }, notfound: { START: 'scanning', CANCEL: 'idle' }, lookupOffline: { START: 'scanning', CANCEL: 'idle' },
};
export type PackState = 'draft' | 'saved';
export type PackEvent = 'SAVE' | 'CHANGE';
export const PACK: Transition<PackState, PackEvent> = { draft: { SAVE: 'saved' }, saved: { CHANGE: 'draft' } };
export type SplitState = 'draft' | 'validated';
export type SplitEvent = 'VALIDATE' | 'CHANGE';
export const SPLIT: Transition<SplitState, SplitEvent> = { draft: { VALIDATE: 'validated' }, validated: { CHANGE: 'draft' } };
export type WearEvent = 'FLAG' | 'SERVICE' | 'RETIRE' | 'RESTORE';
export const WEAR: Transition<Wear, WearEvent> = { ok: { FLAG: 'due', RETIRE: 'retired' }, due: { SERVICE: 'ok', RETIRE: 'retired' }, retired: { RESTORE: 'ok' } };

export interface KitSlice {
  items: GearItem[]; ui: 'ok' | 'loading' | 'error'; q: string; cat: string; focusId: string;
  scan: { state: ScanState; mode: 'barcode' | 'manual'; code: string; found?: { labelFr: string; cat: string; sub: string; weightG: number }; torch: boolean };
  form: { name: string; cat: string; weight: string; touched: boolean };
  recent: string[];
  pack: { state: PackState; L: PackL; color: string; modules: string[] };
  split: { state: SplitState; assign: Record<string, string | null> };
  targetG: number; mtab: 'calendar' | 'consumables'; selDay: string | null; histOpen: string | null;
}
const initial: KitSlice = {
  items: SEED_ITEMS, ui: 'ok', q: '', cat: 'all', focusId: 'g2',
  scan: { state: 'idle', mode: 'barcode', code: '', torch: false },
  form: { name: '', cat: 'abri_bivouac', weight: '', touched: false }, recent: ['g2'],
  pack: { state: 'draft', L: 45, color: 'sauge', modules: ['lateral', 'avant', 'matelas', 'ceinture'] },
  split: { state: 'draft', assign: { g2: null, g5: 'u-mathieu', g6: 'u-mathieu', g7: null, g12: 'u-claire' } },
  targetG: 14000, mtab: 'calendar', selDay: null, histOpen: null,
};
export const useKit = createSlice('kit', initial);
export const kitSet = (fn: (d: KitSlice) => void) => useKit.getState().set(fn);
export const toast = (tone: 'success' | 'info' | 'warning' | 'danger', textFr: string) => useDemo.getState().toast({ tone, textFr });

/* ---------- Calculs ---------- */
export const sel = (items: GearItem[]) => items.filter((i) => i.selected && i.wear !== 'retired');
export const sumG = (items: GearItem[]) => items.reduce((a, i) => a + i.weightG, 0);
export const packG = (p: KitSlice['pack']) => PACK_G[p.L] + MODULES.filter((m) => p.modules.includes(m.id)).reduce((a, m) => a + m.g, 0);
export const capacityL = (p: KitSlice['pack']) => p.L + MODULES.filter((m) => p.modules.includes(m.id)).reduce((a, m) => a + m.l, 0);
export const fillL = (items: GearItem[]) => Math.round(items.reduce((a, i) => a + i.volL, 0) * 10) / 10;
export const totalG = (k: KitSlice) => packG(k.pack) + sumG(sel(k.items));
export const zoneAvailable = (z: Zone, p: KitSlice['pack']) => { const m = ZONES.find((x) => x.id === z)?.module; return !m || p.modules.includes(m); };
/** Objets placés dans une zone dont le module est absent du sac. */
export const zoneConflicts = (k: KitSlice) => sel(k.items).filter((i) => !zoneAvailable(i.zone, k.pack));
export const byCategory = (items: GearItem[]) => {
  const map = new Map<string, number>();
  items.forEach((i) => map.set(i.cat, (map.get(i.cat) ?? 0) + i.weightG));
  return [...map.entries()].map(([cat, g]) => ({ cat, label: catLabel(cat), g })).sort((a, b) => b.g - a.g);
};
/** Sous-catégories avec au moins deux objets sélectionnés : doublons potentiels (à juger par vous). */
export const duplicates = (items: GearItem[]) => {
  const m = new Map<string, GearItem[]>();
  items.forEach((i) => { if (!i.consumable) m.set(i.sub, [...(m.get(i.sub) ?? []), i]); });
  return [...m.values()].filter((v) => v.length > 1);
};
export const splitItems = (k: KitSlice) => sel(k.items).filter((i) => i.shared);
export const personalG = (k: KitSlice) => sumG(sel(k.items).filter((i) => !i.shared));
export const carried = (k: KitSlice, pid: string) => (pid === ME ? personalG(k) : DECLARED_BASE_G[pid] ?? 0) + splitItems(k).filter((i) => k.split.assign[i.id] === pid).reduce((a, i) => a + i.weightG, 0);
export const unassigned = (k: KitSlice) => splitItems(k).filter((i) => !k.split.assign[i.id]);
/** Équilibrage glouton : objets du plus lourd au plus léger vers le participant le moins chargé. Ne touche que ce qui n'est pas attribué. */
export function balance(k: KitSlice): Record<string, string | null> {
  const a = { ...k.split.assign }; const load: Record<string, number> = {};
  PARTICIPANTS.forEach((p) => { load[p] = carried({ ...k, split: { ...k.split, assign: a } }, p); });
  [...unassigned(k)].sort((x, y) => y.weightG - x.weightG).forEach((i) => { const p = [...PARTICIPANTS].sort((x, y) => load[x] - load[y])[0]; a[i.id] = p; load[p] += i.weightG; });
  return a;
}
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const fmtDate = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
export const fmtDateLong = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
export const isOverdue = (i: GearItem) => !!i.nextMaint && i.nextMaint <= TODAY;

/* ---------- Actions (changent réellement l'état ; transitions refusées = toast d'avertissement) ---------- */
export function setWear(id: string, e: WearEvent) {
  const k = useKit.getState(); const item = k.items.find((x) => x.id === id); if (!item) return false;
  const nxt = e === 'SERVICE' && item.wear === 'ok' ? 'ok' : transition(WEAR, item.wear, e, `matériel:${id}`);
  if (!nxt) { toast('warning', e === 'SERVICE' ? 'Matériel hors service : remettez-le en service avant de marquer un entretien.' : 'Changement d’état impossible pour ce matériel.'); return false; }
  kitSet((d) => {
    const x = d.items.find((y) => y.id === id)!; x.wear = nxt;
    if (e === 'SERVICE') { x.lastMaint = TODAY; x.nextMaint = x.intervalDays ? addDays(TODAY, x.intervalDays) : x.nextMaint; x.history.unshift({ date: TODAY, labelFr: x.maintFr ?? 'Entretien' }); }
    if (e === 'RETIRE') x.selected = false;
  });
  toast(e === 'SERVICE' ? 'success' : 'info', e === 'SERVICE' ? 'Entretien enregistré' : e === 'RETIRE' ? 'Marqué hors service, retiré du kit' : e === 'RESTORE' ? 'Remis en service' : 'Signalé à entretenir');
  return true;
}
export function packChange() { const k = useKit.getState(); if (k.pack.state === 'saved') { const n = transition(PACK, 'saved', 'CHANGE', 'sac'); if (n) kitSet((d) => { d.pack.state = n; }); } }
export function splitChange() { const k = useKit.getState(); if (k.split.state === 'validated') { const n = transition(SPLIT, 'validated', 'CHANGE', 'répartition'); if (n) kitSet((d) => { d.split.state = n; }); } }
export function addItem(p: { labelFr: string; cat: string; sub?: string; weightG: number; sourceFr: string }) {
  const id = `g${100 + useKit.getState().items.length}`;
  kitSet((d) => { d.items.unshift(it({ id, labelFr: p.labelFr, cat: p.cat, sub: p.sub ?? 'divers', tid: 'saisie_manuelle', weightG: p.weightG, volL: Math.max(0.2, Math.round(p.weightG / 400) / 2), selected: false, sourceFr: p.sourceFr })); d.recent.unshift(id); d.recent = d.recent.slice(0, 3); });
  return id;
}

/* ---------- Préparations d'états (setups) ---------- */
const reset = (fn: (d: KitSlice) => void) => kitSet(fn);
const allAssigned = (d: KitSlice) => { d.split.assign = { g2: 'u-hugo', g5: 'u-mathieu', g6: 'u-lea', g7: 'u-claire', g12: 'u-tony' }; };
export const kitSetups: Record<string, () => void> = {
  invEmpty: () => reset((d) => { d.items = []; d.recent = []; }),
  invLoading: () => reset((d) => { d.ui = 'loading'; }),
  invError: () => reset((d) => { d.ui = 'error'; }),
  itemOverdue: () => reset((d) => { d.focusId = 'g10'; d.items.find((i) => i.id === 'g10')!.nextMaint = '2026-07-02'; }),
  itemRetired: () => reset((d) => { d.focusId = 'g2'; const x = d.items.find((i) => i.id === 'g2')!; x.wear = 'retired'; x.selected = false; }),
  itemMissing: () => reset((d) => { d.focusId = 'zz-inconnu'; }),
  scanScanning: () => { useDemo.getState().permission('camera', 'EXPLAIN'); useDemo.getState().permission('camera', 'ALLOW'); reset((d) => { d.scan.state = 'scanning'; }); },
  scanDenied: () => { const p = useDemo.getState().permission; p('camera', 'EXPLAIN'); p('camera', 'DENY'); },
  scanManual: () => reset((d) => { d.scan.mode = 'manual'; }),
  scanManualError: () => reset((d) => { d.scan.mode = 'manual'; d.form.touched = true; }),
  scanFound: () => { const p = useDemo.getState().permission; p('camera', 'EXPLAIN'); p('camera', 'ALLOW'); reset((d) => { d.scan.state = 'found'; d.scan.code = '3760243910587'; d.scan.found = { labelFr: 'Sac de randonnée 45 L', cat: 'portage_bagagerie', sub: 'port_sacs_dos', weightG: 1480 }; }); },
  scanNotFound: () => { const p = useDemo.getState().permission; p('camera', 'EXPLAIN'); p('camera', 'ALLOW'); reset((d) => { d.scan.state = 'notfound'; d.scan.code = '0000000000000'; }); },
  scanOffline: () => { const p = useDemo.getState().permission; p('camera', 'EXPLAIN'); p('camera', 'ALLOW'); reset((d) => { d.scan.state = 'lookupOffline'; d.scan.code = '3760243910587'; }); },
  packOver: () => reset((d) => { d.pack.L = 25; d.pack.modules = ['lateral', 'avant', 'matelas', 'ceinture']; }),
  packSaved: () => reset((d) => { d.pack.state = 'saved'; }),
  packZoneConflict: () => reset((d) => { d.pack.modules = ['lateral']; }),
  packEmpty: () => reset((d) => { d.items.forEach((i) => { i.selected = false; }); }),
  analysisOver: () => reset((d) => { d.targetG = 9000; }),
  analysisEmpty: () => reset((d) => { d.items.forEach((i) => { i.selected = false; }); }),
  splitBalanced: () => reset(allAssigned),
  splitValidated: () => reset((d) => { allAssigned(d); d.split.state = 'validated'; }),
  splitEmpty: () => reset((d) => { d.items.forEach((i) => { i.shared = false; }); }),
  maintConsumables: () => reset((d) => { d.mtab = 'consumables'; }),
  maintLow: () => reset((d) => { d.mtab = 'consumables'; d.items.find((i) => i.id === 'g7')!.consumable!.qty = 0; }),
  maintEmpty: () => reset((d) => { d.items.forEach((i) => { i.trackWear = false; i.consumable = undefined; }); }),
};
