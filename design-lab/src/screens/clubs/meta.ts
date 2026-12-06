import { ns, type ScreenMeta, type StateDef } from '../../core/screens';

const P = '03-Planches-parcours/';
const R11 = `${P}11-Clubs-sorties-rencontres.png`, R30 = `${P}30-Clubs-et-evenements.png`, R34 = `${P}34-Statistiques-et-progression.png`, R10 = '02-Ecrans-principaux/10-Clubs-et-sorties.png';
const common: StateDef[] = [
  { id: 'loading', labelFr: 'Chargement', setup: 'clubsLoading' },
  { id: 'error', labelFr: 'Erreur récupérable', setup: 'clubsError' },
  { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } },
  { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } },
  { id: 'long', labelFr: 'Texte 160 % + contenu long', prefs: { longContent: true, textScale: 160 } },
];

const meta: ScreenMeta[] = [
  { id: 'clubs-explore-map', titleFr: 'Explorer les clubs', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/ClubsExplore.tsx', status: 'target', repoRoute: '/communaute', refs: [R30, R10], refIds: ['clubs-explore-map'],
    entry: ['world', 'search-global-suggestions'], exits: ['club-detail', 'outing-detail', 'club-create'], deps: ['Géolocalisation pour « à proximité » (à vérifier) : la démo mesure depuis Pralognan'],
    states: ns(...common.filter((s) => s.id !== 'long'), { id: 'long', labelFr: 'Texte 160 %', prefs: { textScale: 160 } }),
    descriptionFr: 'Carte MapLibre réelle (LabMap) avec pins de clubs, onglets Clubs/Événements, filtres Tous/Publics/Privés, feuille triée par distance. Équivalent produit : /communaute (CommunauteClient).' },
  { id: 'club-detail', titleFr: 'Club', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/ClubDetail.tsx', params: ['clubId'], status: 'existing-verified', repoRoute: '/clubs/[id]', repoFiles: ['src/components/clubs/ClubLiquidGlassV8.tsx'], refs: [R11, R10], refIds: ['club-detail'],
    entry: ['clubs-explore-map', 'search-global-suggestions'], exits: ['outing-detail', 'outing-create', 'club-leaderboard'],
    states: ns({ id: 'non-member', labelFr: 'Non membre', setup: 'clubNonMember' }, { id: 'organizer', labelFr: 'Organisateur (quitter refusé)', setup: 'clubOrganizer' }, ...common),
    descriptionFr: 'Rejoindre / quitter réels (club privé : demande à valider ; organisateur ne peut pas quitter ; quitter annule les inscriptions du club). Fil, sorties, membres.' },
  { id: 'club-create', titleFr: 'Créer un club', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/ClubCreate.tsx', status: 'target', repoRoute: '/clubs/nouveau (redirige vers /communaute)', repoFiles: ['src/components/clubs/drawer/ClubCreateDrawerBody.tsx'], refs: [R30], refIds: ['club-create'],
    entry: ['clubs-explore-map', 'world'], exits: ['club-detail'], deps: ['Sélecteur de photos natif (à vérifier)'], states: ns(...common.filter((s) => s.id !== 'loading' && s.id !== 'error')),
    descriptionFr: 'Nom*, description n/120, thématique, localisation, confidentialité. Validation (nom obligatoire, doublon refusé) ; création simulée locale, vous devenez organisateur.' },
  { id: 'outing-detail', titleFr: 'Sortie de club', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/OutingDetail.tsx', params: ['outingId'], status: 'existing-verified', repoRoute: '/sorties/[id]', refs: [R11], refIds: ['outing-detail'],
    entry: ['club-detail', 'outings-calendar', 'clubs-explore-map'], exits: ['outing-admin', 'club-detail'],
    states: ns({ id: 'requested', labelFr: 'Demande en attente', setup: 'outingRequested' }, { id: 'enrolled', labelFr: 'Inscrit', setup: 'outingEnrolled' }, { id: 'full', labelFr: 'Complet (liste d’attente proposée)', setup: 'outingFull' },
      { id: 'waitlisted', labelFr: 'Sur liste d’attente', setup: 'outingWaitlisted' }, { id: 'non-member', labelFr: 'Non membre du club', setup: 'outingNonMember' }, ...common),
    descriptionFr: 'Machine ENROLL (open → requested → enrolled / full → waitlisted → cancelled) ; annulation avec confirmation ; hors ligne et invité refusés ; chevauchement avec le voyage signalé.' },
  { id: 'outing-create', titleFr: 'Organiser une sortie', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/OutingCreate.tsx', params: ['clubId'], status: 'target', repoRoute: null, repoFiles: ['src/components/clubs/drawer/ClubSortiesDrawerBody.tsx'], refs: [R11], refIds: ['outing-create'],
    entry: ['club-detail'], exits: ['outing-detail'], states: ns({ id: 'member-only', labelFr: 'Simple membre (publication refusée)', setup: 'outingMember' }, ...common.filter((s) => s.id !== 'loading' && s.id !== 'error')),
    descriptionFr: 'Formulaire complet ; seuls les organisateurs publient ; sortie ajoutée localement (calendrier, club, détail).' },
  { id: 'outings-calendar', titleFr: 'Calendrier des sorties', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/OutingsCalendar.tsx', status: 'target', repoRoute: null, refs: [R30], refIds: ['outings-calendar'],
    entry: ['club-detail', 'world'], exits: ['outing-detail'], states: ns({ id: 'mine', labelFr: 'Mes sorties', setup: 'calMine' }, { id: 'invitations', labelFr: 'Invitations', setup: 'calInvites' }, { id: 'invitations-empty', labelFr: 'Aucune invitation', setup: 'calInvitesEmpty' }, ...common),
    descriptionFr: 'Mois de juillet 2026 avec points, filtre par jour, trois onglets ; accepter une invitation passe par la machine ENROLL (liste d’attente si complet).' },
  { id: 'outing-admin', titleFr: 'Administrer la sortie', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/OutingAdmin.tsx', params: ['outingId'], status: 'target', repoRoute: null, refs: [R30], refIds: ['outing-admin'],
    entry: ['outing-detail'], exits: ['outing-detail', 'outing-create'],
    states: ns({ id: 'tony-request', labelFr: 'Avec la demande de Tony', setup: 'adminTonyRequest' }, { id: 'near-full', labelFr: '1 place restante', setup: 'adminNearFull' }, { id: 'full', labelFr: 'Complet (valider refusé)', setup: 'adminFull' }, { id: 'empty', labelFr: 'Aucune demande', setup: 'adminEmpty' },
      { id: 'not-organizer', labelFr: 'Non organisateur (lecture seule)', setup: 'adminNonOrganizer' }, ...common),
    descriptionFr: 'Persona de démo : Léa, organisatrice. Valider consomme une place, refuser demande confirmation, complet → liste d’attente / promotion.' },
  { id: 'partner-request', titleFr: 'Bouteille à la mer', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/PartnerRequest.tsx', status: 'target', repoRoute: null, refs: [R11], refIds: ['partner-request'],
    entry: ['clubs-explore-map', 'world'], exits: ['outbox'], deps: ['Notification des partenaires : envoi réel hors maquette (à vérifier)'],
    states: ns({ id: 'filled', labelFr: 'Message saisi, aucun partenaire coché', setup: 'partnerFilled' }, { id: 'queued', labelFr: 'En file d’envoi (hors ligne)', env: { net: 'offline' }, setup: 'partnerQueued' }, ...common.filter((s) => s.id !== 'loading' && s.id !== 'error')),
    descriptionFr: 'Partenaires potentiels JAMAIS pré-cochés ; envoi simulé ; hors ligne = file d’envois, jamais affiché « envoyé ».' },
  { id: 'club-leaderboard', titleFr: 'Classement du club', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/ClubLeaderboard.tsx', params: ['clubId'], status: 'target', repoRoute: null, repoFiles: ['src/components/clubs/drawer/ClubPokedexDrawerBody.tsx'], refs: [R34], refIds: ['club-leaderboard'],
    entry: ['club-detail', 'challenge-detail'], exits: ['club-detail', 'challenge-detail'],
    states: ns({ id: 'after-challenge', labelFr: 'Après le défi (+500)', setup: 'lbAfterChallenge' }, { id: 'empty', labelFr: 'Saison vide', setup: 'lbEmpty' }, { id: 'non-member', labelFr: 'Non membre', setup: 'lbNonMember' }, ...common),
    descriptionFr: 'Rang recalculé à partir des points réellement crédités ; réservé aux membres ; données de démonstration étiquetées.' },
  { id: 'challenge-detail', titleFr: 'Défi : Tour des lacs alpins', domain: 'clubs', kind: 'screen', tab: null, file: 'clubs/ChallengeDetail.tsx', status: 'target', repoRoute: null, refs: [R34], refIds: ['challenge-detail'],
    entry: ['club-leaderboard', 'club-detail'], exits: ['club-leaderboard', 'explorer'], deps: ['Validation par trace GPS d’une sortie terminée (à vérifier)'],
    states: ns({ id: 'four-of-five', labelFr: '4/5 lacs', setup: 'challenge4' }, { id: 'completed', labelFr: 'Terminé (500 pts crédités)', setup: 'challengeDone' }, ...common),
    descriptionFr: '3/5 par défaut : aucun point avant 5/5 ; à la complétion, 500 points crédités une seule fois ; validation par trace simulée.' },
];
export default meta;
