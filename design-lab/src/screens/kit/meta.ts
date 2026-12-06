import { ns, type ScreenMeta, type StateDef } from '../../core/screens';
const P = '03-Planches-parcours/';
const LONG: StateDef = { id: 'long', labelFr: 'Contenu long, texte 160 %', prefs: { longContent: true, textScale: 160 } };
const OFFLINE: StateDef = { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } };
const GUEST: StateDef = { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } };
const meta: ScreenMeta[] = [
  { id: 'gear-inventory', titleFr: 'Mon inventaire', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/GearInventory.tsx', status: 'target', repoRoute: '/kit-studio',
    refs: [P + '07-Kit-inventaire-et-preparation.png'], refIds: ['gear-inventory'], entry: ['prepare', 'trip-kit-checklist'], exits: ['gear-add-scan', 'gear-item-detail', 'pack-configurator', 'pack-weight-analysis'],
    states: ns({ id: 'empty', labelFr: 'Inventaire vide', setup: 'invEmpty' }, { id: 'loading', labelFr: 'Chargement', setup: 'invLoading' }, { id: 'error', labelFr: 'Erreur récupérable', setup: 'invError' }, OFFLINE, GUEST, LONG),
    descriptionFr: 'Inventaire personnel : recherche, scan, catégories de la taxonomie (LKDV_GEAR_TAXONOMY), sélection d’objets et poids total recalculé. Équivalent produit : kit-studio / matériel.' },
  { id: 'gear-item-detail', titleFr: 'Mon matériel', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/GearItemDetail.tsx', params: ['id'], status: 'target', repoRoute: null,
    refs: [P + '26-Gestion-du-materiel.png'], refIds: ['gear-item-detail'], entry: ['gear-inventory', 'gear-maintenance-consumables'], exits: ['gear-inventory', 'gear-maintenance-consumables'],
    states: ns({ id: 'overdue', labelFr: 'Entretien en retard', setup: 'itemOverdue' }, { id: 'retired', labelFr: 'Hors service', setup: 'itemRetired' }, { id: 'missing', labelFr: 'Objet introuvable', setup: 'itemMissing' }, GUEST, LONG),
    descriptionFr: 'Fiche d’un objet : état (bon / à entretenir / hors service via machine), caractéristiques, entretien et historique. « Marquer entretenu » refusé si hors service.' },
  { id: 'gear-add-scan', titleFr: 'Ajouter un équipement', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/GearAddScan.tsx', status: 'dependency', repoRoute: null,
    refs: [P + '26-Gestion-du-materiel.png'], refIds: ['gear-add-scan'], entry: ['gear-inventory'], exits: ['gear-item-detail', 'gear-inventory'],
    deps: ['Caméra et lecteur de codes-barres (à vérifier)', 'Base de fiches produits par code-barres, réseau requis (à vérifier)', 'Lampe torche (à vérifier)'],
    states: ns({ id: 'scanning', labelFr: 'Scan en cours (simulé)', perms: { camera: 'granted' }, setup: 'scanScanning' }, { id: 'permission-denied', labelFr: 'Caméra refusée', setup: 'scanDenied' },
      { id: 'found', labelFr: 'Code reconnu', setup: 'scanFound' }, { id: 'notfound', labelFr: 'Code inconnu', setup: 'scanNotFound' }, { id: 'lookup-offline', labelFr: 'Fiche indisponible hors ligne', env: { net: 'offline' }, setup: 'scanOffline' },
      { id: 'manual', labelFr: 'Saisie manuelle', setup: 'scanManual' }, { id: 'manual-error', labelFr: 'Saisie manuelle invalide', setup: 'scanManualError' }, OFFLINE, LONG),
    descriptionFr: 'Ajout par code-barres (aperçu caméra simulé) ou saisie manuelle toujours possible. Caméra refusée = état dédié avec repli ; code inconnu ou hors ligne = rien d’ajouté.' },
  { id: 'pack-configurator', titleFr: 'Configuration du sac', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/PackConfigurator.tsx', status: 'target', repoRoute: '/kit-studio',
    refs: [P + '07-Kit-inventaire-et-preparation.png', '02-Ecrans-principaux/05-Kit-Studio.png'], refIds: ['pack-configurator'], entry: ['gear-inventory', 'pack-weight-analysis'], exits: ['pack-weight-analysis', 'gear-inventory'],
    states: ns({ id: 'over-capacity', labelFr: 'Sac trop plein (25 L)', setup: 'packOver' }, { id: 'saved', labelFr: 'Configuration enregistrée', setup: 'packSaved' }, { id: 'zone-conflict', labelFr: 'Zone sans module', setup: 'packZoneConflict' }, { id: 'empty', labelFr: 'Aucun objet sélectionné', setup: 'packEmpty' }, GUEST, LONG),
    descriptionFr: 'Configurateur NEUTRE (sac générique, silhouette et zones de chargement, aucune marque) : volume, couleur, modules, zones. Poids = gabarit + modules + objets. Enregistrement refusé si trop plein ou zone sans module.' },
  { id: 'pack-weight-analysis', titleFr: 'Poids du sac', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/PackWeightAnalysis.tsx', status: 'target', repoRoute: null,
    refs: [P + '26-Gestion-du-materiel.png'], refIds: ['pack-weight-analysis'], entry: ['gear-inventory', 'pack-configurator'], exits: ['pack-configurator', 'group-gear-split', 'gear-inventory', 'gear-item-detail'],
    states: ns({ id: 'over-target', labelFr: 'Au-dessus de l’objectif', setup: 'analysisOver' }, { id: 'empty', labelFr: 'Rien à peser', setup: 'analysisEmpty' }, OFFLINE, LONG),
    descriptionFr: 'Jauge poids / objectif réglable, répartition par catégorie calculée depuis les objets, suggestions justifiées (doublons détectés, objet le plus lourd) étiquetées « Suggestion ».' },
  { id: 'group-gear-split', titleFr: 'Matériel collectif', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/GroupGearSplit.tsx', status: 'target', repoRoute: null,
    refs: [P + '07-Kit-inventaire-et-preparation.png'], refIds: ['group-gear-split'], entry: ['gear-inventory', 'pack-weight-analysis', 'trip-kit-checklist'], exits: ['gear-inventory'],
    states: ns({ id: 'balanced', labelFr: 'Tout attribué', setup: 'splitBalanced' }, { id: 'validated', labelFr: 'Répartition validée', setup: 'splitValidated' }, { id: 'empty', labelFr: 'Aucun matériel partagé', setup: 'splitEmpty' }, OFFLINE, LONG),
    descriptionFr: 'Répartition du matériel collectif entre les 5 participants. Objet non attribué = conflit : validation refusée ; « Équilibrer » attribue réellement aux moins chargés.' },
  { id: 'gear-maintenance-consumables', titleFr: 'Entretien & consommables', domain: 'kit', kind: 'screen', tab: 'prepare', file: 'kit/GearMaintenance.tsx', status: 'target', repoRoute: null,
    refs: [P + '26-Gestion-du-materiel.png'], refIds: ['gear-maintenance-consumables'], entry: ['gear-inventory', 'gear-item-detail'], exits: ['gear-item-detail'],
    states: ns({ id: 'consumables', labelFr: 'Onglet consommables', setup: 'maintConsumables' }, { id: 'low-stock', labelFr: 'Consommable épuisé', setup: 'maintLow' }, { id: 'empty', labelFr: 'Aucun suivi', setup: 'maintEmpty' }, OFFLINE, LONG),
    descriptionFr: 'Calendrier de rappels d’entretien (mois navigable, « Fait » met à jour dernier/prochain entretien) et niveaux de consommables (stock bas / épuisé).' },
];
export default meta;
