import { ns, type ScreenMeta } from '../../core/screens';

const GUEST_DEFAULT = { id: 'default', labelFr: 'Par défaut (non connecté)', env: { session: 'guest' as const } };
const LONG = { id: 'long', labelFr: 'Texte 160 % + contenu long', prefs: { longContent: true, textScale: 160 as const } };
const OFFLINE = { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' as const } };
const REF1 = '03-Planches-parcours/01-Inscription-et-onboarding.png';
const REF35 = '03-Planches-parcours/35-Compte-confidentialite-securite.png';
const SOCIAL_DEP = 'Connexion Apple / Google (fournisseurs OAuth non branchés — à vérifier)';

const meta: ScreenMeta[] = [
  { id: 'onboarding-welcome', titleFr: 'Bienvenue', domain: 'onboarding', kind: 'fullscreen', tab: null, file: 'home/Welcome.tsx', status: 'target', repoRoute: null, refs: [REF1], refIds: ['onboarding-welcome'],
    entry: ['premier lancement'], exits: ['onboarding-activities', 'auth-login'],
    states: [GUEST_DEFAULT, LONG], descriptionFr: 'Premier écran : globe décoratif, « Commencer » (onboarding 4 étapes) ou « Se connecter ». Sans stepper.' },
  { id: 'onboarding-activities', titleFr: 'Qu’aimez-vous faire ?', domain: 'onboarding', kind: 'fullscreen', tab: null, file: 'home/Activities.tsx', status: 'target', repoRoute: null, refs: [REF1], refIds: ['onboarding-activities'],
    entry: ['onboarding-welcome'], exits: ['onboarding-create-account'],
    states: ns({ id: 'selected', labelFr: '3 familles choisies', setup: 'familiesThree' }, { id: 'max', labelFr: '5 familles (maximum atteint)', setup: 'familiesMax' }, LONG),
    descriptionFr: 'Étape 1/4 : familles d’activités issues du référentiel unique (12 familles / 88 activités), jusqu’à 5, puis activité principale (règle la carte). Passer est permis.' },
  { id: 'onboarding-create-account', titleFr: 'Créer mon compte', domain: 'onboarding', kind: 'fullscreen', tab: null, file: 'home/CreateAccount.tsx', status: 'dependency', repoRoute: null, refs: [REF1], refIds: ['onboarding-create-account'],
    entry: ['onboarding-activities'], exits: ['permissions-primer', 'auth-login'], deps: [SOCIAL_DEP, 'Création de compte Supabase Auth (simulée ici)'],
    states: ns({ id: 'keyboard', labelFr: 'Clavier ouvert (champ e-mail focalisé)', setup: 'focusSignupEmail' }, { id: 'invalid', labelFr: 'Erreurs de validation', setup: 'signupInvalid' },
      { id: 'email-exists', labelFr: 'E-mail déjà utilisé', setup: 'signupExists' }, { id: 'offline', labelFr: 'Hors ligne (saisie conservée)', setup: 'signupOffline', env: { net: 'offline' } }, LONG),
    descriptionFr: 'Étape 2/4 : e-mail + mot de passe (œil), CGU obligatoires (erreur reliée, CTA jamais « actif à tort »). Apple/Google présentés comme « à vérifier » ; Facebook retiré (incohérent avec la connexion).' },
  { id: 'permissions-primer', titleFr: 'Avant de commencer', domain: 'onboarding', kind: 'fullscreen', tab: null, file: 'home/PermissionsPrimer.tsx', status: 'dependency', repoRoute: null, refs: [REF1], refIds: [],
    entry: ['onboarding-create-account'], exits: ['profile-edit'], deps: ['Permissions natives position et notifications (Capacitor / navigateur — à vérifier)'],
    states: ns({ id: 'notifications', labelFr: 'Notifications (position accordée)', perms: { location: 'granted' } }, { id: 'denied', labelFr: 'Position refusée', perms: { location: 'denied' } },
      { id: 'done', labelFr: 'Terminé (accordée / refusée)', perms: { location: 'granted', notifications: 'denied' } }, LONG),
    descriptionFr: 'Étape 3/4 : explications position puis notifications avec PermissionPrimer, un seul CTA à la fois. Refuser et « plus tard » sont des chemins normaux.' },
  { id: 'profile-edit', titleFr: 'Mon profil', domain: 'onboarding', kind: 'screen', tab: null, file: 'home/ProfileEdit.tsx', params: [], status: 'target', repoRoute: '/profil', refs: [REF1], refIds: ['profile-edit'],
    entry: ['onboarding (étape 4/4)', 'profil'], exits: ['activity-preferences', 'session-expired', 'auth-login', 'explorer'],
    states: ns({ id: 'onboarding', labelFr: 'Étape 4/4 (onboarding)', setup: 'profileOnboarding' }, { id: 'draft', labelFr: 'Brouillon modifié', setup: 'profileDirty' }, OFFLINE,
      { id: 'session-expired', labelFr: 'Session expirée (brouillon conservé)', env: { session: 'expired' }, setup: 'expiredWithDraft' }, { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } }, LONG),
    descriptionFr: 'Avatar (initiales, pas de visage généré), Nom / Lieu / Niveau / Langue éditables par feuille, centres d’intérêt → préférences. Brouillon conservé ; enregistrement refusé si session expirée, mis en attente hors ligne.',
    platformNotesFr: 'Équivalent produit : /profil (Profile6040Shell). Photo : sélecteur natif (à vérifier).' },
  { id: 'activity-preferences', titleFr: 'Mes préférences d’activités', domain: 'account', kind: 'screen', tab: null, file: 'home/ActivityPrefs.tsx', status: 'target', repoRoute: null, refs: [REF35], refIds: ['activity-preferences'],
    entry: ['profile-edit'], exits: ['profile-edit'],
    states: ns({ id: 'max', labelFr: '5 favorites (6e refusée)', setup: 'prefsMax' }, { id: 'empty', labelFr: 'Aucune favorite', setup: 'prefsEmpty' }, LONG),
    descriptionFr: 'Jusqu’à 5 activités favorites (le 6e choix est refusé avec message), niveau, effort souhaité, dénivelé max conseillé (préférences, pas des garanties). Enregistrer règle l’activité principale.' },
  { id: 'auth-login', titleFr: 'Connexion', domain: 'onboarding', kind: 'fullscreen', tab: null, file: 'home/Login.tsx', params: [], status: 'dependency', repoRoute: '/connexion', refs: [REF35], refIds: ['auth-login'],
    entry: ['onboarding-welcome', 'session-expired', 'écran réservé aux comptes (?next=)'], exits: ['explorer', 'onboarding-welcome', 'next'], deps: [SOCIAL_DEP, 'Envoi du lien magique par e-mail (simulé ici)'],
    states: [GUEST_DEFAULT, { id: 'invalid', labelFr: 'Identifiants invalides', setup: 'loginInvalid', env: { session: 'guest' } }, { id: 'offline', labelFr: 'Hors ligne', setup: 'loginOffline', env: { net: 'offline', session: 'guest' } }, { id: 'magic-sent', labelFr: 'Lien magique envoyé (simulé)', setup: 'loginMagicSent', env: { session: 'guest' } },
      { id: 'signed-in', labelFr: 'Déjà connecté', env: { session: 'signedIn' } }, LONG],
    descriptionFr: 'Mot de passe ou lien magique, SIMULÉS (compte d’essai affiché, badge Démo). Redirection post-connexion par l’unique paramètre `next` (id d’écran validé, jamais d’URL libre). Lien profond avec redirection : #/auth-login?next=profile-edit.',
    platformNotesFr: 'Incohérence du dépôt : /connexion?redirect= (5 usages : Profile6040Shell, PublicProfileV2, ClubMapState, PostDrawer, DrawerAuthRequired) vs ?next= (≥ 10 usages). La maquette n’implémente que `next`.' },
  { id: 'session-expired', titleFr: 'Session expirée', domain: 'account', kind: 'modal', tab: null, under: 'profile-edit', file: 'home/SessionExpired.tsx', params: [], status: 'target', repoRoute: null, refs: [REF35], refIds: [],
    entry: ['action nécessitant une session (profile-edit)'], exits: ['next', 'profile-edit', 'auth-login'],
    states: ns({ id: 'draft', labelFr: 'Brouillon en cours', env: { session: 'expired' }, setup: 'expiredWithDraft' }, OFFLINE, { id: 'wrong-password', labelFr: 'Mot de passe incorrect', setup: 'reconnectBad' }, LONG),
    descriptionFr: 'Reconnexion en place : le brouillon n’est jamais perdu, retour à l’écran d’origine (`next`). Refusée hors ligne ou si le mot de passe est faux. « Plus tard » laisse la session expirée.' },
];
export default meta;
