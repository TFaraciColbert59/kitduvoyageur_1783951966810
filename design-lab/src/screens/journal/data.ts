/** Données de démonstration du journal et de l'atlas (déterministes, fictives). Aucune photo tierce : vignettes génératives (Thumb). */
export type ThumbKind = 'mountain' | 'lake' | 'sea' | 'forest' | 'snow' | 'city' | 'indoor' | 'product' | 'sky';

export interface Notebook { id: string; titleFr: string; datesFr: string; photos: number; kind: ThumbKind; shared: boolean; collab?: boolean; days: number }
export const NOTEBOOKS: Notebook[] = [
  { id: 'nb-alpes', titleFr: 'Les Alpes autrement', datesFr: '12 – 15 juillet', photos: 28, kind: 'lake', shared: false, collab: true, days: 4 },
  { id: 'nb-thabor', titleFr: 'Tour du Mont Thabor', datesFr: '21 – 24 juin', photos: 42, kind: 'mountain', shared: false, days: 4 },
  { id: 'nb-vanoise', titleFr: 'Lacs de la Vanoise', datesFr: '3 – 6 août', photos: 35, kind: 'sky', shared: true, days: 4 },
  { id: 'nb-rouge', titleFr: 'Aiguille Rouge', datesFr: '17 juillet', photos: 18, kind: 'snow', shared: true, days: 1 },
];

export interface Step { id: string; day: number; timeFr: string; titleFr: string; subFr?: string; icon: string; textFr?: string; photos?: number; comments?: number }
export const DAYS = [
  { n: 1, labelFr: 'Jour 1', dateFr: '12 juil.' }, { n: 2, labelFr: 'Jour 2', dateFr: '13 juil.' },
  { n: 3, labelFr: 'Jour 3', dateFr: '14 juil.' }, { n: 4, labelFr: 'Jour 4', dateFr: '15 juil.' },
];
export const STEPS: Step[] = [
  { id: 's1', day: 1, timeFr: '08:12', titleFr: 'Arrivée à Chambéry', icon: 'train' },
  { id: 's2', day: 1, timeFr: '10:00', titleFr: 'Randonnée d’approche', subFr: '7,5 km · D+ 650 m · 3 h', icon: 'hiker' },
  { id: 's3', day: 1, timeFr: '15:00', titleFr: 'Refuge de la Vanoise', subFr: 'Nuit · Demi-pension', icon: 'house', textFr: 'Belle montée sous un ciel limpide. Accueil chaleureux au refuge et vue incroyable sur les sommets.', photos: 12, comments: 3 },
  { id: 's4', day: 1, timeFr: '19:30', titleFr: 'Dîner au refuge', icon: 'bed' },
  { id: 's5', day: 2, timeFr: '07:42', titleFr: 'Lac de Roselend', subFr: 'Le calme avant le départ.', icon: 'map-pin', photos: 4 },
  { id: 's6', day: 2, timeFr: '11:15', titleFr: 'Cormet de Roselend', subFr: '2 196 m · 9,1 km · 2 h 30', icon: 'mountain', photos: 6 },
  { id: 's7', day: 3, timeFr: '09:00', titleFr: 'Col de la Vanoise', subFr: 'Panorama sur les glaciers', icon: 'peak', photos: 9 },
  { id: 's8', day: 4, timeFr: '12:30', titleFr: 'Retour à Pralognan', subFr: 'Fin de la boucle', icon: 'flag' },
];

export interface Memory { id: string; titleFr: string; placeFr: string; dateFr: string; kind: 'photo' | 'video' | 'step'; photos: number; idx: number }
export const MEMORIES: Memory[] = [
  { id: 'm1', titleFr: 'Lac d’altitude', placeFr: 'Lac des Vaches', dateFr: '13 juil.', kind: 'photo', photos: 2, idx: 6 },
  { id: 'm2', titleFr: 'Marmotte au bord du sentier', placeFr: 'Les Barmettes', dateFr: '12 juil.', kind: 'photo', photos: 1, idx: 14 },
  { id: 'm3', titleFr: 'Arrivée au refuge', placeFr: 'Refuge du Col de la Vanoise', dateFr: '12 juil.', kind: 'step', photos: 3, idx: 30 },
  { id: 'm4', titleFr: 'Passage du col, en vidéo', placeFr: 'Col de la Vanoise', dateFr: '14 juil.', kind: 'video', photos: 1, idx: 24 },
];

export interface Species { id: string; nameFr: string; latin: string; group: 'Mammifère' | 'Plante' | 'Oiseau'; baseObs: number; kind: ThumbKind; presenceFr: string; frequencyFr: string; habitatFr: string; protectionFr: string; infoFr: string; descFr: string }
export const SPECIES: Species[] = [
  { id: 'sp-chamois', nameFr: 'Chamois', latin: 'Rupicapra rupicapra', group: 'Mammifère', baseObs: 4, kind: 'mountain', presenceFr: 'Toute l’année', frequencyFr: 'Commun', habitatFr: 'Pentes rocheuses, pelouses d’altitude', protectionFr: 'Statut réglementaire à vérifier', infoFr: 'Reste à distance : le dérangement hivernal est coûteux pour l’animal.', descFr: 'Ongulé de montagne agile, reconnaissable à ses cornes en crochet et à son masque facial sombre.' },
  { id: 'sp-bruyere', nameFr: 'Bruyère', latin: 'Calluna vulgaris', group: 'Plante', baseObs: 6, kind: 'forest', presenceFr: 'Été – automne', frequencyFr: 'Commune', habitatFr: 'Landes, sous-bois clairs, sols acides', protectionFr: 'Non protégée (à vérifier)', infoFr: 'Floraison tardive qui nourrit de nombreux insectes.', descFr: 'Petit arbrisseau couvert de fleurs roses en grappes.' },
  { id: 'sp-mesange', nameFr: 'Mésange charbonnière', latin: 'Parus major', group: 'Oiseau', baseObs: 3, kind: 'forest', presenceFr: 'Toute l’année', frequencyFr: 'Commune', habitatFr: 'Bois, jardins, parcs, lisières', protectionFr: 'Espèce protégée en France (à vérifier)', infoFr: 'Présente partout, même en ville.', descFr: 'Petite mésange vive et familière, reconnaissable à sa tête noire, ses joues blanches et son ventre jaune orné d’une bande noire.' },
  { id: 'sp-edelweiss', nameFr: 'Edelweiss', latin: 'Leontopodium nivale', group: 'Plante', baseObs: 2, kind: 'snow', presenceFr: 'Juillet – septembre', frequencyFr: 'Localisée', habitatFr: 'Pelouses rocailleuses calcaires, 1 800 – 3 000 m', protectionFr: 'Espèce protégée (à vérifier)', infoFr: 'Ne pas cueillir.', descFr: 'Petite plante laineuse en étoile blanche, emblème des Alpes.' },
  { id: 'sp-marmotte', nameFr: 'Marmotte', latin: 'Marmota marmota', group: 'Mammifère', baseObs: 2, kind: 'mountain', presenceFr: 'Avril – octobre', frequencyFr: 'Commune', habitatFr: 'Pelouses alpines, éboulis', protectionFr: 'Statut réglementaire à vérifier', infoFr: 'Ne pas la nourrir.', descFr: 'Rongeur social des prairies d’altitude, qui hiberne en famille.' },
  { id: 'sp-gentiane', nameFr: 'Gentiane acaule', latin: 'Gentiana acaulis', group: 'Plante', baseObs: 1, kind: 'sky', presenceFr: 'Mai – août', frequencyFr: 'Assez commune', habitatFr: 'Pelouses d’altitude', protectionFr: 'Statut réglementaire à vérifier', infoFr: 'Ne pas confondre avec les autres gentianes bleues.', descFr: 'Grande fleur bleue en trompette posée au ras du sol.' },
  { id: 'sp-knautie', nameFr: 'Knautie des champs', latin: 'Knautia arvensis', group: 'Plante', baseObs: 0, kind: 'forest', presenceFr: 'Juin – septembre', frequencyFr: 'Commune', habitatFr: 'Prairies, talus, lisières', protectionFr: 'Non protégée (à vérifier)', infoFr: 'Très visitée par les abeilles et les bourdons.', descFr: 'Fleur violet pâle en capitule, tiges velues, feuilles découpées.' },
  { id: 'sp-orchis', nameFr: 'Orchis mâle', latin: 'Orchis mascula', group: 'Plante', baseObs: 0, kind: 'forest', presenceFr: 'Avril – juin', frequencyFr: 'Assez commune', habitatFr: 'Prairies fraîches, sous-bois', protectionFr: 'Statut réglementaire à vérifier', infoFr: 'Les orchidées sauvages se photographient, elles ne se cueillent pas.', descFr: 'Orchidée à épi pourpre, feuilles parfois tachées.' },
  { id: 'sp-renard', nameFr: 'Renard roux', latin: 'Vulpes vulpes', group: 'Mammifère', baseObs: 0, kind: 'forest', presenceFr: 'Toute l’année', frequencyFr: 'Commun', habitatFr: 'Lisières, prairies, villages', protectionFr: 'Statut réglementaire à vérifier', infoFr: 'Plus actif à l’aube et au crépuscule.', descFr: 'Canidé au pelage roux et à la queue touffue.' },
];
export const GROUPS = ['Toutes', 'Animaux', 'Plantes', 'Oiseaux'] as const;
export type GroupFilter = typeof GROUPS[number];
export const groupMatch = (f: GroupFilter, s: Species) => f === 'Toutes' || (f === 'Animaux' && s.group === 'Mammifère') || (f === 'Plantes' && s.group === 'Plante') || (f === 'Oiseaux' && s.group === 'Oiseau');
export const BASE_COLLECTION = 47; // espèces déjà confirmées (démo) hors observations en attente

export interface Candidate { id: string; nameFr: string; latin: string; pct: number; spId?: string; criteriaFr: string }
export const CANDIDATES: Candidate[] = [
  { id: 'c1', nameFr: 'Knautie des champs', latin: 'Knautia arvensis', pct: 58, spId: 'sp-knautie', criteriaFr: 'Feuilles basales entières à peu découpées, tige velue, capitule large (3 – 4 cm).' },
  { id: 'c2', nameFr: 'Scabieuse des prés', latin: 'Scabiosa columbaria', pct: 32, criteriaFr: 'Feuilles de tige très découpées, capitule plus petit, fleurs bleu-lilas.' },
  { id: 'c3', nameFr: 'Knautie à feuilles fines', latin: 'Knautia collina', pct: 10, criteriaFr: 'Feuilles toutes finement découpées, tiges moins velues.' },
];

export const REGIONS = [
  { id: 'r-alpes-nord', nameFr: 'Alpes du Nord', explored: true, hikes: 24, km: 412, kind: 'mountain' as ThumbKind },
  { id: 'r-vanoise', nameFr: 'Vanoise', explored: true, hikes: 18, km: 301, kind: 'snow' as ThumbKind },
  { id: 'r-beaufortain', nameFr: 'Beaufortain', explored: true, hikes: 9, km: 120, kind: 'lake' as ThumbKind },
  { id: 'r-chartreuse', nameFr: 'Chartreuse', explored: false, hikes: 3, km: 41, kind: 'forest' as ThumbKind },
  { id: 'r-aravis', nameFr: 'Aravis', explored: false, hikes: 2, km: 28, kind: 'mountain' as ThumbKind },
  { id: 'r-ecrins', nameFr: 'Écrins', explored: false, hikes: 0, km: 0, kind: 'sky' as ThumbKind },
];
