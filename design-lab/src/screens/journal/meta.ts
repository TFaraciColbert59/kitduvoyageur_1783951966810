import { ns, type ScreenMeta, type StateDef } from '../../core/screens';

const P13 = '03-Planches-parcours/13-Carnet-et-biodiversite.png', P32 = '03-Planches-parcours/32-Carnet-avance.png', P33 = '03-Planches-parcours/33-Atlas-vivant.png', P06 = '03-Planches-parcours/06-Activites-et-performances.png';
const P34 = '03-Planches-parcours/34-Statistiques-et-progression.png';
const st = (id: string, labelFr: string, setup: string, extra: Partial<StateDef> = {}): StateDef => ({ id, labelFr, setup, ...extra });
const common = (screen: string) => [
  st('loading', 'Chargement', `${screen}Loading`), st('error', 'Erreur récupérable', `${screen}Error`), st('empty', 'Vide', `${screen}Empty`),
];
const offline: StateDef = { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } };
const long: StateDef = { id: 'long', labelFr: 'Texte agrandi 160 %', prefs: { longContent: true, textScale: 160 } };

const meta: ScreenMeta[] = [
  {
    id: 'notebooks-list', titleFr: 'Mes carnets', domain: 'journal', kind: 'screen', tab: null, file: 'journal/Notebooks.tsx', status: 'target', repoRoute: '/carnets (redirige vers /communaute)',
    refs: [P13, '02-Ecrans-principaux/12-Carnet.png'], refIds: ['notebooks-list'], entry: ['world', 'profile'], exits: ['notebook-timeline', 'memory-add'],
    states: ns(...common('notebooks'), offline, { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } }, long),
    descriptionFr: 'Onglets Mes carnets / Partagés, cartes carnet (dates, photos, mini-tracé), « Créer un carnet » (crée réellement un carnet local). Équivalent produit : carnets du profil (CarnetDrawer).',
  },
  {
    id: 'notebook-timeline', titleFr: 'Carnet de voyage', domain: 'journal', kind: 'screen', tab: null, file: 'journal/Timeline.tsx', params: ['notebookId'], status: 'existing-verified', repoRoute: '/carnets/[id]', repoFiles: ['src/app/carnets/[id]/page.tsx', 'src/components/carnet/v2/CarnetScreenV2.tsx'],
    refs: [P32, '02-Ecrans-principaux/12-Carnet.png'], refIds: ['notebook-timeline'], entry: ['notebooks-list', 'trip-hub'], exits: ['memory-add', 'memory-map', 'story-editor', 'trip-retrospective'],
    states: ns(st('empty', 'Jour sans étape', 'timelineEmpty'), st('loading', 'Chargement', 'timelineLoading'), st('recit', 'Volet Récit', 'timelineRecit'), st('bilan', 'Volet Bilan', 'timelineBilan'), offline, long),
    descriptionFr: 'Chronologie par jour avec étapes dépliables, volets Récit / Souvenirs / Bilan. Équivalent produit : CarnetScreenV2.',
  },
  {
    id: 'memory-add', titleFr: 'Ajouter un souvenir', domain: 'journal', kind: 'screen', tab: null, file: 'journal/MemoryAdd.tsx', status: 'dependency', repoRoute: null,
    refs: [P13], refIds: ['memory-add'], entry: ['notebook-timeline', 'activity-finished'], exits: ['notebook-timeline'],
    deps: ['Sélecteur de photos du système (à vérifier)', 'Synchronisation hors ligne du carnet (à vérifier)'],
    states: ns(st('no-photo', 'Sans photo', 'memNoPhoto'), offline, long),
    descriptionFr: 'Photo (retirable), lieu obligatoire, date, note 200 car., visibilité (Privé par défaut). Enregistre dans la tranche du carnet.',
  },
  {
    id: 'story-editor', titleFr: 'Éditer le récit', domain: 'journal', kind: 'screen', tab: null, file: 'journal/StoryEditor.tsx', status: 'dependency', repoRoute: null,
    refs: [P32], refIds: ['story-editor'], entry: ['notebook-timeline'], exits: ['notebook-timeline'],
    deps: ['Édition collaborative temps réel (à vérifier)', 'Ajout de photo/vidéo depuis la médiathèque (à vérifier)'],
    states: ns(st('draft', 'Brouillon non enregistré', 'storyDraft'), st('failed', 'Échec hors ligne', 'storyFailed', { env: { net: 'offline' } }), st('offline', 'Hors ligne (enregistré)', 'storySaved', { env: { net: 'offline' } }), st('private', 'Récit privé', 'storyPrivate'), long),
    descriptionFr: 'Éditeur en verre (la planche montre une feuille crème opaque, non reproduite). Sauvegarde : brouillon / enregistré / échec hors ligne ; publier refusé si l’enregistrement échoue.',
  },
  {
    id: 'memory-map', titleFr: 'Carte des souvenirs', domain: 'journal', kind: 'fullscreen', tab: null, file: 'journal/MemoryMap.tsx', status: 'target', repoRoute: null,
    refs: [P32], refIds: ['memory-map'], entry: ['notebook-timeline'], exits: ['notebook-timeline', 'memory-add'],
    states: ns(st('empty', 'Aucun souvenir', 'mapEmpty'), st('videos', 'Filtre Vidéos', 'mapVideos'), { id: 'tiles-failed', labelFr: 'Tuiles en échec', env: { tiles: 'failed' } }, offline, long),
    descriptionFr: 'LabMap : tracé de démonstration + marqueurs de souvenirs filtrables, fiche inférieure. Fond hors ligne = repli local sans tuiles.',
  },
  {
    id: 'trip-retrospective', titleFr: 'Rétrospective du voyage', domain: 'journal', kind: 'screen', tab: null, file: 'journal/Retrospective.tsx', status: 'dependency', repoRoute: null,
    refs: [P32], refIds: ['trip-retrospective'], entry: ['notebook-timeline'], exits: ['notebook-timeline'],
    deps: ['Génération de vidéo/rétrospective (à vérifier)', 'Export PDF et partage (à vérifier)'],
    states: ns(st('generating', 'Génération en cours', 'retroLoading'), st('error', 'Génération interrompue', 'retroError'), offline, long),
    descriptionFr: 'Aperçu simulé, tag « Suggestion » (pas de faits), titre/chapitres modifiables, export et partage simulés avec confirmation.',
  },
  {
    id: 'species-identify-camera', titleFr: 'Identifier une espèce', domain: 'atlas', kind: 'fullscreen', tab: null, file: 'journal/IdentifyCamera.tsx', status: 'dependency', repoRoute: null,
    refs: [P13, '02-Ecrans-principaux/13-Atlas-du-vivant.png'], refIds: ['species-identify-camera'], entry: ['discoveries-collection', 'biodiversity-map'], exits: ['species-identify-result'],
    deps: ['Caméra (permission système) (à vérifier)', 'Modèle d’identification d’espèces, local ou serveur (à vérifier)'],
    states: ns({ id: 'permission-notasked', labelFr: 'Permission à demander', perms: { camera: 'notAsked' } }, { id: 'permission-denied', labelFr: 'Caméra refusée', perms: { camera: 'denied' } }, { id: 'granted', labelFr: 'Caméra autorisée', perms: { camera: 'granted' } }, long),
    descriptionFr: 'Viseur simulé (aucun flux caméra réel), importer une photo, déclencheur. Refus de caméra : parcours d’import.',
  },
  {
    id: 'species-identify-result', titleFr: 'Résultat d’identification', domain: 'atlas', kind: 'screen', tab: null, file: 'journal/IdentifyResult.tsx', status: 'dependency', repoRoute: null,
    refs: [P33], refIds: ['species-identify-result'], entry: ['species-identify-camera'], exits: ['observation-add', 'discoveries-collection', 'species-identify-camera'],
    deps: ['Modèle d’identification d’espèces (à vérifier)', 'Caméra (à vérifier)'],
    states: [{ id: 'default', labelFr: 'Identification incertaine 58 %', setup: 'identUncertain' }, st('analyzing', 'Analyse en cours', 'identAnalyzing'), st('alt-selected', 'Alternative choisie (32 %)', 'identAlt'), st('confirmed', 'Confirmée par l’utilisateur', 'identConfirmed'), st('rejected', 'Rejetée par l’utilisateur', 'identRejected'), st('error', 'Analyse en échec', 'identError'), st('offline', 'Hors ligne', 'identOffline', { env: { net: 'offline' } }), { id: 'long', labelFr: 'Texte agrandi 160 %', prefs: { longContent: true, textScale: 160 }, setup: 'identUncertain' }],
    descriptionFr: 'Confiance chiffrée + alternatives ; jamais confirmée automatiquement. Confirmer/rejeter écrit réellement dans s.observations.',
  },
  {
    id: 'species-detail', titleFr: 'Fiche espèce', domain: 'atlas', kind: 'screen', tab: null, file: 'journal/SpeciesDetail.tsx', params: ['speciesId'], status: 'target', repoRoute: null,
    refs: [P33], refIds: ['species-detail'], entry: ['discoveries-collection', 'biodiversity-map'], exits: ['observation-add', 'discoveries-collection'],
    states: ns(st('pending', 'Observation à confirmer (Edelweiss)', 'speciesPending'), st('loading', 'Chargement', 'speciesLoading'), st('missing', 'Espèce introuvable', 'speciesMissing'), long),
    descriptionFr: 'Chips groupe/saison/fréquence, habitat, protection (« À confirmer », base de démo), collections, observation en attente confirmable.',
  },
  {
    id: 'observation-add', titleFr: 'Ajouter une observation', domain: 'atlas', kind: 'screen', tab: null, file: 'journal/ObservationAdd.tsx', status: 'dependency', repoRoute: null,
    refs: [P33], refIds: ['observation-add'], entry: ['species-detail', 'species-identify-result'], exits: ['discoveries-collection'],
    deps: ['Sélecteur de photos (à vérifier)', 'Position floutée côté serveur pour l’Atlas public (à vérifier)'],
    states: ns(st('empty-species', 'Espèce non choisie', 'obsNoSpecies'), st('public', 'Confidentialité publique', 'obsPublic'), offline, long),
    descriptionFr: 'Espèce, date, localisation facultative floutée, collection, notes, confidentialité (Privée par défaut). Enregistre dans s.observations.',
  },
  {
    id: 'discoveries-collection', titleFr: 'Mes découvertes', domain: 'atlas', kind: 'screen', tab: null, file: 'journal/Discoveries.tsx', status: 'target', repoRoute: null,
    refs: [P13, '02-Ecrans-principaux/13-Atlas-du-vivant.png'], refIds: ['discoveries-collection'], entry: ['world', 'biodiversity-map'], exits: ['species-detail', 'species-identify-camera'],
    states: ns(...common('collection'), offline, { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } }, st('confirmed-edelweiss', 'Edelweiss confirmée', 'collectionConfirmed'), long),
    descriptionFr: 'Compteur 47 / 100 dérivé des observations confirmées par l’utilisateur ; recherche, filtres Animaux/Plantes/Oiseaux, anneaux confirmé / en attente.',
  },
  {
    id: 'biodiversity-map', titleFr: 'Biodiversité près de moi', domain: 'atlas', kind: 'fullscreen', tab: null, file: 'journal/BiodiversityMap.tsx', status: 'target', repoRoute: null,
    refs: [P33, '02-Ecrans-principaux/13-Atlas-du-vivant.png'], refIds: ['biodiversity-map'], entry: ['world', 'discoveries-collection'], exits: ['species-detail', 'discoveries-collection'],
    deps: ['Source d’observations ouvertes (à vérifier, ex. données de biodiversité en open data)'],
    states: ns(st('loading', 'Chargement', 'bioLoading'), st('error', 'Erreur récupérable', 'bioError'), st('empty', 'Aucune observation', 'bioEmpty'), st('list', 'Vue Liste', 'bioList'), { id: 'gps-denied', labelFr: 'Position refusée', perms: { location: 'denied' } }, { id: 'tiles-failed', labelFr: 'Tuiles en échec', env: { tiles: 'failed' } }, offline, long),
    descriptionFr: 'LabMap autour d’Annecy (rayon 5 km), pins espèces « Observé », feuille des espèces, onglets Carte/Liste/Collections.',
  },
  {
    id: 'explored-regions', titleFr: 'Mes régions explorées', domain: 'atlas', kind: 'screen', tab: null, file: 'journal/Regions.tsx', status: 'target', repoRoute: null,
    refs: [P34], refIds: ['explored-regions'], entry: ['world', 'progress'], exits: ['performances'],
    states: ns(...common('regions'), st('list', 'Vue Liste', 'regionsList'), st('progress', 'Vue Progression', 'regionsProgress'), offline, long),
    descriptionFr: 'Schéma des massifs (non à l’échelle), critère « Explorée » affiché (8 randonnées), totaux dérivés des données.',
  },
  {
    id: 'performances', titleFr: 'Mes performances', domain: 'journal', kind: 'screen', tab: null, file: 'journal/Performances.tsx', status: 'dependency', repoRoute: null,
    refs: [P06], refIds: ['performances'], entry: ['world', 'activity-finished'], exits: ['activity-finished'],
    deps: ['Import et analyse de fichiers GPX/FIT (à vérifier)', 'Montre connectée (à vérifier)'],
    states: ns(...common('perf'), st('history', 'Historique', 'perfHistory'), st('records', 'Records', 'perfRecords'), st('import-error', 'Import GPX en échec', 'perfImportError'), st('imported', 'GPX importé', 'perfImported'), offline, long),
    descriptionFr: 'Barres hebdomadaires (4/6/12 semaines), totaux calculés, dernières activités, records, import GPX/FIT simulé.',
  },
];
export default meta;
