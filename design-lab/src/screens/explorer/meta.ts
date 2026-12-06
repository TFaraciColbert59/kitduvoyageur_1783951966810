import { ns, type ScreenMeta } from '../../core/screens';
const R = (f: string) => f;
const meta: ScreenMeta[] = [
  {
    id: 'explorer', titleFr: 'Explorer', domain: 'explorer', kind: 'screen', tab: 'explorer', file: 'explorer/Explorer.tsx', status: 'existing-verified',
    repoRoute: '/explorer', repoFiles: ['src/app/explorer/page.tsx', 'src/features/explorer-v2'],
    refs: [R('02-Ecrans-principaux/02-Explorer.png'), R('03-Planches-parcours/02-Explorer-et-recherche.png')],
    entry: ['tab:explorer', 'launch'], exits: ['route-detail', 'poi-detail', 'explorer-compare', 'activity-picker', 'offline-downloads-manager', 'world'],
    states: ns(
      { id: 'offline-no-zone', labelFr: 'Hors ligne, zone non téléchargée', env: { net: 'offline' }, noteFr: 'Carte de repli locale, sans tuiles ; accès aux zones.' },
      { id: 'offline-zone', labelFr: 'Hors ligne, zone installée', env: { net: 'offline' }, setup: 'explorerZoneInstalled' },
      { id: 'tiles-failed', labelFr: 'Tuiles en échec', env: { tiles: 'failed' } },
      { id: 'gps-denied', labelFr: 'Position refusée', perms: { location: 'denied' } },
      { id: 'slow', labelFr: 'Réseau faible', env: { net: 'slow' } },
      { id: 'empty', labelFr: 'Aucun résultat (filtres)', setup: 'explorerEmpty' },
      { id: 'guest', labelFr: 'Invité', env: { session: 'guest' } },
      { id: 'long', labelFr: 'Texte agrandi 160 %', prefs: { textScale: 160 } },
    ),
    descriptionFr: 'Carte MapLibre plein écran + feuille de résultats synchronisée (filtres du profil d’activité).',
  },
  {
    id: 'route-detail', titleFr: 'Détail d’itinéraire', domain: 'explorer', kind: 'sheet', tab: null, under: 'explorer', file: 'explorer/RouteDetail.tsx', params: ['routeId'], status: 'existing-verified',
    repoRoute: '/explorer?route=', refs: ['02-Ecrans-principaux/03-Fiche-itineraire.png'],
    entry: ['explorer'], exits: ['compas-brief', 'offline-zone-download', 'poi-detail', 'weather-forecast-map', 'field-reports'],
    states: ns({ id: 'segment', labelFr: 'Tronçon sélectionné', setup: 'routeSegment' }, { id: 'offline', labelFr: 'Hors ligne', env: { net: 'offline' } }, { id: 'long', labelFr: 'Contenu long', prefs: { longContent: true, textScale: 130 } }),
    descriptionFr: 'KPIs, profil altimétrique ↔ tronçons ↔ carte, POI avec preuve, accès « à confirmer ».',
  },
  {
    id: 'explorer-compare', titleFr: 'Comparer', domain: 'explorer', kind: 'sheet', tab: null, under: 'explorer', file: 'explorer/Compare.tsx', status: 'target', repoRoute: null,
    entry: ['explorer'], exits: ['route-detail'], states: ns({ id: 'single', labelFr: 'Un seul itinéraire', setup: 'compareSingle' }),
    descriptionFr: 'Comparaison sur mêmes critères ; repli non confirmé jamais proposé comme viable.',
  },
  {
    id: 'poi-detail', titleFr: 'Point d’intérêt', domain: 'explorer', kind: 'sheet', tab: null, under: 'explorer', file: 'explorer/PoiDetail.tsx', params: ['poiId'], status: 'existing-verified', repoRoute: '/explorer?poi=',
    entry: ['explorer', 'route-detail'], exits: ['booking-detail', 'field-reports'], states: ns({ id: 'unknown', labelFr: 'Info inconnue', setup: 'poiUnknown' }),
    descriptionFr: 'Fiche POI : preuve, source datée, réservation si refuge confirmé.',
  },
  {
    id: 'activity-picker', titleFr: 'Choisir une activité', domain: 'explorer', kind: 'sheet', tab: null, under: 'explorer', file: 'explorer/ActivityPicker.tsx', status: 'existing-verified', repoRoute: '/explorer (sélecteur)',
    entry: ['explorer'], exits: ['explorer'], states: ns(), descriptionFr: '88 activités canoniques par famille, recherche sans accents.',
  },
];
export default meta;
