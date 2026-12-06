import { ns, type ScreenMeta } from '../../core/screens';
const P21 = '03-Planches-parcours/21-Meteo-et-securite.png';
const P05 = '03-Planches-parcours/05-Budget-reservations-securite.png';
const OFFLINE = { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' as const } };
const LONG = { id: 'long', labelFr: 'Texte agrandi 160 %', prefs: { longContent: true, textScale: 160 as const } };
const meta: ScreenMeta[] = [
  {
    id: 'weather-forecast-map', titleFr: 'Météo & carte', domain: 'safety', kind: 'screen', tab: null, file: 'safety/WeatherForecastMap.tsx', status: 'target', repoRoute: null,
    refs: [P21], refIds: ['weather-forecast-map'], entry: ['route-detail', 'trip-safety-summary', 'prepare'], exits: ['weather-alert-detail', 'trip-safety-summary'],
    deps: ['Couche radar de pluie : source de tuiles à vérifier', 'Fournisseur de prévision réel (Open-Meteo, à vérifier) : ici données de démo déterministes'],
    states: ns(
      { id: 'tomorrow', labelFr: 'Demain', setup: 'forecastTomorrow' },
      { id: 'loading', labelFr: 'Chargement', setup: 'forecastLoading' },
      { id: 'error', labelFr: 'Prévision indisponible (récupérable)', setup: 'forecastError' },
      OFFLINE, LONG,
    ),
    descriptionFr: 'Prévision « Open-Meteo (démo) » horodatée, jamais présentée comme observation : conditions du moment, prévisions horaires ou par jour, carte LabMap du point de prévision. Actualiser est refusé hors ligne. Équivalent produit : PwaWeatherNotifier / météo du Compas.',
  },
  {
    id: 'trip-safety-summary', titleFr: 'Sécurité du voyage', domain: 'safety', kind: 'screen', tab: null, file: 'safety/TripSafetySummary.tsx', status: 'target', repoRoute: null,
    refs: [P21], refIds: ['trip-safety-summary'], entry: ['weather-forecast-map', 'trip-hub', 'trip-conditions-safety'], exits: ['weather-alert-detail', 'field-reports', 'emergency', 'live-location-sharing', 'trip-conditions-safety'],
    states: ns(
      { id: 'restrictions', labelFr: 'Volet Restrictions', setup: 'summaryRestrictions' },
      { id: 'risks', labelFr: 'Volet Risques', setup: 'summaryRisks' },
      { id: 'infos', labelFr: 'Volet Infos', setup: 'summaryInfos' },
      { id: 'loading', labelFr: 'Chargement', setup: 'summaryLoading' },
      { id: 'error', labelFr: 'Alertes indisponibles (récupérable)', setup: 'summaryError' },
      { id: 'empty', labelFr: 'Aucune alerte reçue', setup: 'summaryEmpty' },
      OFFLINE, LONG,
    ),
    descriptionFr: 'Synthèse sécurité en 4 volets. Pas de verdict « Globalement favorable » non sourcé : la synthèse compte les alertes confirmées et les points à confirmer. Chaque point porte un EvidenceBadge.',
  },
  {
    id: 'weather-alert-detail', titleFr: 'Alerte : orages en montagne', domain: 'safety', kind: 'screen', tab: null, file: 'safety/WeatherAlertDetail.tsx', status: 'target', repoRoute: null,
    refs: [P21], refIds: ['weather-alert-detail'], entry: ['trip-safety-summary', 'weather-forecast-map', 'notifications'], exits: ['explorer', 'trip-safety-summary'],
    deps: ['Notifications push d’alerte : permission et service à vérifier (aucun import PushNotifications dans le dépôt)'],
    states: ns(
      { id: 'acked', labelFr: 'Alerte lue, conseils cochés', setup: 'alertAcked' },
      { id: 'expired', labelFr: 'Alerte échue', setup: 'alertExpired' },
      OFFLINE, LONG,
    ),
    descriptionFr: 'Alerte datée et sourcée (Préfecture, démo). Conseils = cases réelles non pré-cochées ; « J’ai pris connaissance » marque aussi la notification comme lue. Alternatives : aucune présentée comme sûre ou viable, toutes « À confirmer ».',
  },
  {
    id: 'live-location-sharing', titleFr: 'Partage de position', domain: 'safety', kind: 'screen', tab: null, file: 'safety/LiveLocationSharing.tsx', status: 'dependency', repoRoute: null,
    refs: [P21], refIds: ['live-location-sharing'], entry: ['trip-safety-summary', 'emergency', 'trip-hub'], exits: ['emergency', 'auth-login'],
    deps: ['Envoi réel de la position aux contacts (service serveur, SMS/push) : à vérifier', 'Position en arrière-plan (permission « toujours », batterie) : à vérifier'],
    states: ns(
      { id: 'granted', labelFr: 'Position autorisée, partage désactivé', perms: { location: 'granted' } },
      { id: 'active', labelFr: 'Partage en cours', perms: { location: 'granted' }, setup: 'shareActive' },
      { id: 'active-offline', labelFr: 'Partage en cours, hors ligne (dernière position envoyée)', env: { net: 'offline' }, setup: 'shareActive' },
      { id: 'stopped', labelFr: 'Partage arrêté', perms: { location: 'granted' }, setup: 'shareStopped' },
      { id: 'permission-denied', labelFr: 'Position refusée', perms: { location: 'denied' } },
      { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } },
      { id: 'gps-weak', labelFr: 'GPS faible', perms: { location: 'granted' }, env: { gpsSignal: 'weak' } },
      { id: 'long', labelFr: 'Texte agrandi 160 %', perms: { location: 'granted' }, prefs: { longContent: true, textScale: 160 } },
    ),
    descriptionFr: 'Partage SIMULÉ : choix des contacts, durée, arrêt (confirmé). Numéros masqués, jamais en clair. Hors ligne : « dernière position envoyée à HH:MM », pas « en cours ». Machine locale off → active → stopped ; miroir dans privacy.liveShare.',
  },
  {
    id: 'trip-conditions-safety', titleFr: 'Conditions et sécurité', domain: 'safety', kind: 'screen', tab: null, file: 'safety/TripConditions.tsx', status: 'target', repoRoute: null,
    refs: [P05], refIds: ['trip-conditions-safety'], entry: ['trip-hub', 'trip-safety-summary'], exits: ['field-reports', 'emergency'],
    states: ns(
      { id: 'loading', labelFr: 'Chargement', setup: 'conditionsLoading' },
      { id: 'error', labelFr: 'Conditions indisponibles (récupérable)', setup: 'conditionsError' },
      OFFLINE, LONG,
    ),
    descriptionFr: 'Conditions générales (prévision, pas observation) + vérifications du terrain avec EvidenceBadge. Remplace le tag « Simulation » ; l’« Alternative sûre » devient « Alternative à étudier » (À confirmer).',
  },
  {
    id: 'field-reports', titleFr: 'Signalements terrain', domain: 'safety', kind: 'screen', tab: null, file: 'safety/FieldReports.tsx', status: 'target', repoRoute: null,
    refs: [P05, P21], refIds: ['field-reports'], entry: ['route-detail', 'trip-conditions-safety', 'trip-safety-summary'], exits: ['emergency', 'outbox'],
    deps: ['Photo jointe au signalement : caméra / médiathèque (à vérifier), non incluse'],
    states: ns(
      { id: 'empty', labelFr: 'Aucun signalement', setup: 'reportsEmpty' },
      { id: 'offline', labelFr: 'Hors ligne (ajout mis en file)', env: { net: 'offline' } },
      { id: 'queued', labelFr: 'Un signalement en file d’envoi', env: { net: 'offline' }, setup: 'reportsQueued' },
      { id: 'guest', labelFr: 'Invité (lecture seule)', env: { session: 'guest' } },
      LONG,
    ),
    descriptionFr: 'Liste + ajout. En ligne un signalement devient « Observé » horodaté ; hors ligne il part dans s.outbox (« En attente d’envoi ») et passe « Observé » quand l’envoi aboutit. Formulaire incomplet refusé.',
  },
  {
    id: 'emergency', titleFr: 'Urgence 112', domain: 'safety', kind: 'screen', tab: null, file: 'safety/Emergency.tsx', status: 'dependency', repoRoute: null,
    refs: [P05], refIds: ['emergency'], entry: ['live-location-sharing', 'trip-conditions-safety', 'trip-safety-summary', 'field-reports'], exits: ['live-location-sharing', 'field-reports'],
    deps: ['Appel du 112 : composeur natif du téléphone (à vérifier) — la maquette ne passe aucun appel', 'GPS natif pour les coordonnées (à vérifier)'],
    states: [
      { id: 'default', labelFr: 'Par défaut (position autorisée)', perms: { location: 'granted' } },
      { id: 'called', labelFr: 'Bouton Appeler pressé (explication)', perms: { location: 'granted' }, setup: 'emergencyCalled' },
      { id: 'permission-notasked', labelFr: 'Position non demandée', perms: { location: 'notAsked' } },
      { id: 'permission-denied', labelFr: 'Position refusée', perms: { location: 'denied' } },
      { id: 'gps-none', labelFr: 'Pas de signal GPS', perms: { location: 'granted' }, env: { gpsSignal: 'none' } },
      { id: 'gps-weak', labelFr: 'GPS faible', perms: { location: 'granted' }, env: { gpsSignal: 'weak' } },
      { id: 'offline', labelFr: 'Hors ligne', perms: { location: 'granted' }, env: { net: 'offline' } },
      { id: 'long', labelFr: 'Texte agrandi 160 %', perms: { location: 'granted' }, prefs: { longContent: true, textScale: 160 } },
    ],
    descriptionFr: 'Écran d’urgence : coordonnées à lire (décimal + DMS, altitude, précision, heure), script pour l’appel, repère connu. « Appeler le 112 » explique que l’appel serait natif ; aucun faux appel.',
  },
];
export default meta;
