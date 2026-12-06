/**
 * Machines à états critiques de la démo (pures, testées dans tests/machines.test.ts).
 * Chaque transition non listée est REFUSÉE (retourne le même état) : aucun faux succès possible.
 * Diagrammes : docs/handoff/state-machines.md
 */

export type Transition<S extends string, E extends string> = Partial<Record<S, Partial<Record<E, S>>>>;

export function step<S extends string, E extends string>(table: Transition<S, E>, state: S, event: E): S {
  return table[state]?.[event] ?? state;
}
export function can<S extends string, E extends string>(table: Transition<S, E>, state: S, event: E): boolean {
  return Boolean(table[state]?.[event]);
}

/* ---------- Sortie (préparation → suivi → fin) ---------- */
export type OutingState = 'idle' | 'preflight' | 'ready' | 'active' | 'paused' | 'offRoute' | 'finished' | 'saved' | 'abandoned';
export type OutingEvent = 'OPEN_PREFLIGHT' | 'PREFLIGHT_OK' | 'START' | 'PAUSE' | 'RESUME' | 'DEVIATE' | 'REJOIN' | 'FINISH' | 'SAVE' | 'DISCARD' | 'RESET';
export const OUTING: Transition<OutingState, OutingEvent> = {
  idle: { OPEN_PREFLIGHT: 'preflight' },
  preflight: { PREFLIGHT_OK: 'ready', RESET: 'idle' },
  ready: { START: 'active', RESET: 'idle' },
  active: { PAUSE: 'paused', DEVIATE: 'offRoute', FINISH: 'finished' },
  paused: { RESUME: 'active', FINISH: 'finished' },
  offRoute: { REJOIN: 'active', PAUSE: 'paused', FINISH: 'finished' },
  finished: { SAVE: 'saved', DISCARD: 'abandoned' },
  saved: { RESET: 'idle' },
  abandoned: { RESET: 'idle' },
};

/* ---------- Réservation + paiement simulé ---------- */
export type BookingState = 'none' | 'selected' | 'held' | 'paying' | 'paymentFailed' | 'confirmed' | 'cancelRequested' | 'cancelled' | 'expired';
export type BookingEvent = 'SELECT' | 'HOLD' | 'PAY' | 'PAY_OK' | 'PAY_FAIL' | 'RETRY' | 'EXPIRE' | 'REQUEST_CANCEL' | 'CONFIRM_CANCEL' | 'KEEP' | 'RESET';
export const BOOKING: Transition<BookingState, BookingEvent> = {
  none: { SELECT: 'selected' },
  selected: { HOLD: 'held', RESET: 'none' },
  held: { PAY: 'paying', EXPIRE: 'expired', RESET: 'none' },
  paying: { PAY_OK: 'confirmed', PAY_FAIL: 'paymentFailed' },
  paymentFailed: { RETRY: 'paying', RESET: 'none' },
  confirmed: { REQUEST_CANCEL: 'cancelRequested' },
  cancelRequested: { CONFIRM_CANCEL: 'cancelled', KEEP: 'confirmed' },
  cancelled: { RESET: 'none' },
  expired: { RESET: 'none' },
};

/* ---------- Publication (avec file d'attente hors ligne) ---------- */
export type PublishState = 'draft' | 'uploading' | 'queuedOffline' | 'failed' | 'published' | 'removed';
export type PublishEvent = 'SUBMIT_ONLINE' | 'SUBMIT_OFFLINE' | 'UPLOAD_OK' | 'UPLOAD_FAIL' | 'NETWORK_BACK' | 'RETRY' | 'EDIT' | 'DELETE';
export const PUBLISH: Transition<PublishState, PublishEvent> = {
  draft: { SUBMIT_ONLINE: 'uploading', SUBMIT_OFFLINE: 'queuedOffline', DELETE: 'removed' },
  uploading: { UPLOAD_OK: 'published', UPLOAD_FAIL: 'failed' },
  queuedOffline: { NETWORK_BACK: 'uploading', EDIT: 'draft', DELETE: 'removed' },
  failed: { RETRY: 'uploading', EDIT: 'draft', DELETE: 'removed' },
  published: { DELETE: 'removed' },
};

/* ---------- Téléchargement de zone hors ligne ---------- */
export type DownloadState = 'notDownloaded' | 'downloading' | 'paused' | 'installed' | 'failed' | 'outdated';
export type DownloadEvent = 'START' | 'PROGRESS_DONE' | 'PAUSE' | 'RESUME' | 'FAIL' | 'RETRY' | 'DELETE' | 'AGE';
export const DOWNLOAD: Transition<DownloadState, DownloadEvent> = {
  notDownloaded: { START: 'downloading' },
  downloading: { PROGRESS_DONE: 'installed', PAUSE: 'paused', FAIL: 'failed' },
  paused: { RESUME: 'downloading', DELETE: 'notDownloaded' },
  failed: { RETRY: 'downloading', DELETE: 'notDownloaded' },
  installed: { DELETE: 'notDownloaded', AGE: 'outdated' },
  outdated: { START: 'downloading', DELETE: 'notDownloaded' },
};

/* ---------- Permission (position, caméra, notifications) ---------- */
export type PermissionState = 'notAsked' | 'explained' | 'granted' | 'denied' | 'revoked';
export type PermissionEvent = 'EXPLAIN' | 'ALLOW' | 'DENY' | 'REVOKE' | 'GRANT_IN_SETTINGS' | 'LATER';
export const PERMISSION: Transition<PermissionState, PermissionEvent> = {
  notAsked: { EXPLAIN: 'explained' },
  explained: { ALLOW: 'granted', DENY: 'denied', LATER: 'notAsked' },
  granted: { REVOKE: 'revoked' },
  denied: { GRANT_IN_SETTINGS: 'granted' },
  revoked: { GRANT_IN_SETTINGS: 'granted' },
};

/* ---------- Génération Compas ---------- */
export type CompasState = 'brief' | 'generating' | 'proposals' | 'chosen' | 'error' | 'partial';
export type CompasEvent = 'GENERATE' | 'DONE' | 'DONE_PARTIAL' | 'FAIL' | 'CHOOSE' | 'EDIT_BRIEF' | 'RETRY';
export const COMPAS: Transition<CompasState, CompasEvent> = {
  brief: { GENERATE: 'generating' },
  generating: { DONE: 'proposals', DONE_PARTIAL: 'partial', FAIL: 'error' },
  partial: { CHOOSE: 'chosen', EDIT_BRIEF: 'brief', RETRY: 'generating' },
  proposals: { CHOOSE: 'chosen', EDIT_BRIEF: 'brief' },
  chosen: { EDIT_BRIEF: 'brief' },
  error: { RETRY: 'generating', EDIT_BRIEF: 'brief' },
};

/* ---------- Inscription à une sortie de club ---------- */
export type EnrollState = 'open' | 'requested' | 'enrolled' | 'waitlisted' | 'cancelled' | 'full';
export type EnrollEvent = 'JOIN' | 'APPROVE' | 'WAITLIST' | 'PROMOTE' | 'CANCEL' | 'REJOIN';
export const ENROLL: Transition<EnrollState, EnrollEvent> = {
  open: { JOIN: 'requested' },
  full: { WAITLIST: 'waitlisted' },
  requested: { APPROVE: 'enrolled', WAITLIST: 'waitlisted', CANCEL: 'cancelled' },
  waitlisted: { PROMOTE: 'enrolled', CANCEL: 'cancelled' },
  enrolled: { CANCEL: 'cancelled' },
  cancelled: { REJOIN: 'requested' },
};

/* ---------- Commande boutique (paiement simulé) ---------- */
export type OrderState = 'cart' | 'delivery' | 'payment' | 'processing' | 'paid' | 'declined' | 'shipped' | 'delivered' | 'returnRequested' | 'refunded';
export type OrderEvent = 'CHECKOUT' | 'ADDRESS_OK' | 'PAY' | 'PAY_OK' | 'PAY_FAIL' | 'RETRY' | 'SHIP' | 'DELIVER' | 'REQUEST_RETURN' | 'REFUND' | 'BACK';
export const ORDER: Transition<OrderState, OrderEvent> = {
  cart: { CHECKOUT: 'delivery' },
  delivery: { ADDRESS_OK: 'payment', BACK: 'cart' },
  payment: { PAY: 'processing', BACK: 'delivery' },
  processing: { PAY_OK: 'paid', PAY_FAIL: 'declined' },
  declined: { RETRY: 'payment', BACK: 'cart' },
  paid: { SHIP: 'shipped' },
  shipped: { DELIVER: 'delivered' },
  delivered: { REQUEST_RETURN: 'returnRequested' },
  returnRequested: { REFUND: 'refunded' },
};

/* ---------- Message (états d'envoi) ---------- */
export type MessageState = 'composing' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'queued';
export type MessageEvent = 'SEND_ONLINE' | 'SEND_OFFLINE' | 'ACK' | 'DELIVER' | 'READ' | 'FAIL' | 'RETRY' | 'NETWORK_BACK';
export const MESSAGE: Transition<MessageState, MessageEvent> = {
  composing: { SEND_ONLINE: 'sending', SEND_OFFLINE: 'queued' },
  queued: { NETWORK_BACK: 'sending' },
  sending: { ACK: 'sent', FAIL: 'failed' },
  failed: { RETRY: 'sending' },
  sent: { DELIVER: 'delivered' },
  delivered: { READ: 'read' },
};

export const MACHINES = { OUTING, BOOKING, PUBLISH, DOWNLOAD, PERMISSION, COMPAS, ENROLL, ORDER, MESSAGE } as const;
