import { ns, type ScreenMeta } from '../../core/screens';
const meta: ScreenMeta[] = [
  { id: 'review', titleFr: 'Index de revue', domain: 'system', kind: 'screen', tab: null, file: 'system/Review.tsx', status: 'target', repoRoute: null,
    entry: ['demo-panel'], exits: ['*'], states: ns(), descriptionFr: 'Ouvre tout écran × état × activité par lien profond déterministe (outil de revue, hors produit).' },
  { id: 'not-found', titleFr: 'Page introuvable', domain: 'system', kind: 'screen', tab: null, file: 'system/NotFound.tsx', status: 'existing-verified', repoRoute: '/not-found',
    entry: ['*'], exits: ['explorer'], states: ns(), descriptionFr: 'Route inconnue, retour sûr.' },
  { id: 'outbox', titleFr: 'Envois en attente', domain: 'system', kind: 'screen', tab: null, file: 'system/Outbox.tsx', status: 'target', repoRoute: null,
    entry: ['offline-pill', 'post-composer'], exits: [], deps: ['Service worker / file d’attente native (à vérifier)'],
    states: ns({ id: 'offline-queued', labelFr: 'Hors ligne, 2 envois', env: { net: 'offline' }, setup: 'outboxQueued' }, { id: 'empty', labelFr: 'Vide' }),
    descriptionFr: 'File hors ligne : rien n’est perdu, envoi automatique au retour du réseau, suppression confirmée.' },
];
export default meta;
