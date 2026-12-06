import { ns, type ScreenMeta } from '../../core/screens';

const PLANCHE_12 = '03-Planches-parcours/12-Messagerie-et-groupes.png';
const PLANCHE_31 = '03-Planches-parcours/31-Messagerie-avancee.png';

const meta: ScreenMeta[] = [
  { id: 'inbox', titleFr: 'Messages', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/Inbox.tsx', status: 'existing-verified', repoRoute: '/messagerie',
    repoFiles: ['src/app/messagerie/page.tsx', 'src/components/messaging/MessagesScreen.tsx'],
    refs: ['02-Ecrans-principaux/09-Messagerie.png', PLANCHE_12], refIds: ['12.1'],
    entry: ['mon-monde', 'notifications'], exits: ['chat-thread'],
    states: ns(
      { id: 'empty', labelFr: 'Aucune conversation', setup: 'messagingEmpty' },
      { id: 'loading', labelFr: 'Chargement (réseau lent)', env: { net: 'slow' } },
      { id: 'error', labelFr: 'Erreur récupérable', setup: 'inboxFailed' },
      { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } },
      { id: 'guest', labelFr: 'Invité (lecture refusée)', env: { session: 'guest' } },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Liste des conversations (groupes, amis, marketplace) avec recherche et non-lus. Équivalent produit : MessagesScreen (/messagerie).' },

  { id: 'chat-thread', titleFr: 'Conversation', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/ChatThread.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    refs: [PLANCHE_31, PLANCHE_12], refIds: ['31.1'],
    entry: ['inbox', 'group-info', 'video-call'], exits: ['group-info', 'group-settings', 'share-sheet', 'video-call'],
    states: ns(
      { id: 'offline', labelFr: 'Hors ligne : envoi en attente', env: { net: 'offline' } },
      { id: 'queued', labelFr: 'Message en attente (hors ligne)', env: { net: 'offline' }, setup: 'chatQueued' },
      { id: 'failed', labelFr: 'Envoi échoué, réessayer', setup: 'chatFailed' },
      { id: 'send-fails', labelFr: 'Prochain envoi échouera', setup: 'chatSendFails' },
      { id: 'keyboard', labelFr: 'Clavier ouvert', env: { keyboard: 300 } },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Fil de messages. États d’envoi : en cours, envoyé (accusé simulé), distribué, lu, en attente du réseau, échec avec reprise. Hors ligne, rien n’est marqué envoyé.' },

  { id: 'group-info', titleFr: 'Infos du groupe', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/GroupInfo.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    refs: [PLANCHE_12], refIds: ['12.2'], entry: ['chat-thread'], exits: ['route-detail', 'inbox'],
    states: ns(
      { id: 'offline', labelFr: 'Hors ligne (quitter bloqué)', env: { net: 'offline' } },
      { id: 'members-error', labelFr: 'Membres : erreur récupérable', setup: 'membersFailed' },
      { id: 'left', labelFr: 'Groupe quitté', setup: 'groupLeft' },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Membres avec rôles, itinéraire partagé, quitter le groupe avec confirmation. Le retrait est réel : la conversation disparaît de la liste.' },

  { id: 'group-settings', titleFr: 'Notifications du groupe', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/GroupSettings.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    refs: [PLANCHE_31], refIds: ['31.4'], entry: ['chat-thread', 'group-info'], exits: ['chat-search'],
    states: ns(
      { id: 'muted', labelFr: 'Conversation muette', setup: 'groupMuted' },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Niveau de notification (tous, prioritaires, muet), confidentialité, recherche dans le groupe.' },

  { id: 'chat-search', titleFr: 'Rechercher dans la conversation', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/ChatSearch.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    refs: [PLANCHE_31], refIds: ['31.3'], entry: ['group-settings', 'chat-thread'], exits: ['chat-thread'],
    states: ns(
      { id: 'no-result', labelFr: 'Aucun résultat', setup: 'searchNoResult' },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Recherche dans les messages et les fichiers d’une conversation, mot surligné. Téléchargement de fichier simulé.' },

  { id: 'share-sheet', titleFr: 'Partager', domain: 'messaging', kind: 'sheet', tab: null, under: 'chat-thread', file: 'messaging/ShareSheet.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    deps: ['Sélecteur de fichiers natif (à vérifier)', 'Géolocalisation native (à vérifier)', 'Photothèque (à vérifier)'],
    refs: [PLANCHE_12], refIds: ['12.3'], entry: ['chat-thread'], exits: ['chat-thread'],
    states: ns(
      { id: 'position-granted', labelFr: 'Position autorisée', perms: { location: 'granted' } },
      { id: 'position-denied', labelFr: 'Position refusée', perms: { location: 'denied' } },
    ),
    descriptionFr: 'Partage au groupe : position (si autorisée), fichier GPX et itinéraire, envoyés comme pièces jointes simulées.' },

  { id: 'group-organization-ai', titleFr: 'Organisation du groupe', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/GroupOrganizationAi.tsx', params: ['threadId'], status: 'target', repoRoute: null,
    deps: ['Proposition assistant LKDV (IA) : génération réelle non présente, proposition simulée (à vérifier)'],
    refs: [PLANCHE_12], refIds: ['12.4'], entry: ['chat-thread', 'group-info'], exits: ['chat-thread'],
    states: ns(
      { id: 'empty', labelFr: 'Pas de proposition', setup: 'proposalNone' },
      { id: 'error', labelFr: 'Proposition : erreur récupérable', setup: 'proposalError' },
      { id: 'applied', labelFr: 'Choix appliqué, en attente du groupe', setup: 'proposalApplied' },
      { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Propositions marquées « Suggestion », non cochées par défaut ; rien n’est appliqué sans action ; l’accord du groupe reste à obtenir.' },

  { id: 'video-call', titleFr: 'Appel vidéo', domain: 'messaging', kind: 'screen', tab: null, file: 'messaging/VideoCall.tsx', params: ['threadId'], status: 'dependency', repoRoute: null,
    deps: ['Appel vidéo temps réel (signalisation et flux WebRTC) : absent de la maquette (à vérifier)', 'Caméra et micro natifs (à vérifier)'],
    refs: [PLANCHE_31], refIds: ['31.2'], entry: ['chat-thread'], exits: ['chat-thread', 'share-sheet'],
    states: ns(
      { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } },
      { id: 'permission-denied', labelFr: 'Caméra refusée', perms: { camera: 'denied' } },
      { id: 'long', labelFr: 'Texte long, 160 %', prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Écran de dépendance : aucun appel n’est simulé. Explique l’indisponibilité et propose écrire ou partager la position.' },
];

export default meta;
