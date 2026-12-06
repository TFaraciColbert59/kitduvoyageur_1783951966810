/**
 * Tranche « messaging » : conversations (métadonnées), réglages de groupe, propositions IA, tâches.
 * Les MESSAGES eux-mêmes vivent dans le store global (`useDemo().messages`) et suivent la machine MESSAGE.
 * Remise à zéro avec la démo (resetSlices).
 */
import { createSlice } from '../../core/slices';

export type Notify = 'all' | 'priority' | 'muted';
export type Role = 'Organisateur' | 'Modérateur' | 'Membre';
export type ProposalState = 'none' | 'ready' | 'error';

export interface Thread {
  id: string;
  titleFr: string;
  kind: 'group' | 'direct';
  memberIds: string[];
  notify: Notify;
  left: boolean;
  /** Aperçu statique pour les conversations sans message dans la démo. */
  previewFr: string;
  timeFr: string;
}
export interface Task { id: string; labelFr: string; ownerId: string; done: boolean }
export interface FileItem { id: string; labelFr: string; sizeFr: string; threadId: string }

export interface MessagingState {
  threads: Thread[];
  /** Compteur déterministe pour les identifiants de messages envoyés. */
  seq: number;
  /** Le prochain envoi en ligne échoue (échec simulé, consommé à l'envoi). */
  failNext: boolean;
  inboxFailed: boolean;
  membersFailed: boolean;
  roles: Record<string, Role>;
  /** Requête de recherche dans la conversation. */
  query: string;
  files: FileItem[];
  proposal: ProposalState;
  /** Cases de la proposition : jamais pré-cochées (décision de l'utilisateur). */
  picks: Record<string, boolean>;
  applied: boolean;
  tasks: Task[];
}

export const useMessaging = createSlice<MessagingState>('messaging', {
  threads: [
    { id: 't-alpes', titleFr: 'Les Alpes · 5 voyageurs', kind: 'group', memberIds: ['u-tony', 'u-claire', 'u-mathieu', 'u-lea', 'u-hugo'], notify: 'all', left: false, previewFr: '', timeFr: '' },
    { id: 't-lea', titleFr: 'Léa Bernard', kind: 'direct', memberIds: ['u-tony', 'u-lea'], notify: 'all', left: false, previewFr: '', timeFr: '' },
    { id: 't-club', titleFr: 'Club Vanoise Ensemble', kind: 'group', memberIds: ['u-tony', 'u-lea', 'u-elise'], notify: 'all', left: false, previewFr: 'Sortie Lac Blanc : 8 places restantes', timeFr: 'Hier' },
    { id: 't-market', titleFr: 'Marketplace · Tente 2 places', kind: 'direct', memberIds: ['u-tony', 'u-elise'], notify: 'all', left: false, previewFr: 'Location : demande à confirmer', timeFr: 'Mar.' },
  ],
  seq: 0,
  failNext: false,
  inboxFailed: false,
  membersFailed: false,
  roles: { 'u-tony': 'Organisateur', 'u-claire': 'Modérateur', 'u-mathieu': 'Membre', 'u-lea': 'Membre', 'u-hugo': 'Membre' },
  query: 'refuge',
  files: [
    { id: 'f1', labelFr: 'Réservation_refuge.pdf', sizeFr: '392 Ko', threadId: 't-alpes' },
    { id: 'f2', labelFr: 'Accès refuge.gpx', sizeFr: '68 Ko', threadId: 't-alpes' },
  ],
  proposal: 'ready',
  picks: {},
  applied: false,
  tasks: [
    { id: 'tk1', labelFr: 'Réserver le bivouac', ownerId: 'u-mathieu', done: false },
    { id: 'tk2', labelFr: 'Préparer le kit groupe', ownerId: 'u-lea', done: false },
    { id: 'tk3', labelFr: 'Vérifier la météo', ownerId: 'u-hugo', done: false },
  ],
});

export const threadById = (id: string) => useMessaging.getState().threads.find((t) => t.id === id);
