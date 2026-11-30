/**
 * Modèle de données des Activités Découverte Collaboratives (« Wikipédia × Reddit » LKDV).
 */

export const DISCOVERY_ACTIVITY_TYPES = [
  { id: 'panorama', label: 'Panorama & Belvédère', shortLabel: 'Panorama' },
  { id: 'baignade', label: 'Baignade naturelle', shortLabel: 'Baignade' },
  { id: 'cascade', label: 'Cascade & Gorge', shortLabel: 'Cascade' },
  { id: 'bien_etre_source', label: 'Source chaude & Sauna', shortLabel: 'Source' },
  { id: 'escalade', label: 'Escalade & Bloc', shortLabel: 'Escalade' },
  { id: 'via_ferrata', label: 'Via Ferrata', shortLabel: 'Via Ferrata' },
  { id: 'kayak_paddle', label: 'Kayak, Paddle & Canoë', shortLabel: 'Pagaie' },
  { id: 'surf_glisse', label: 'Surf & Glisse', shortLabel: 'Glisse' },
  { id: 'velo_spot', label: 'Spot Vélo & Gravel', shortLabel: 'Vélo' },
  { id: 'observation_faune', label: 'Observation Faune & Flore', shortLabel: 'Faune' },
  { id: 'gastronomie_locale', label: 'Gastronomie & Producteur', shortLabel: 'Local' },
  { id: 'artisanat_culture', label: 'Patrimoine & Culture', shortLabel: 'Culture' },
  { id: 'refuge_cabane', label: 'Refuge & Cabane ouverte', shortLabel: 'Cabane' },
  { id: 'bivouac_spot', label: 'Spot Bivouac autorisé', shortLabel: 'Bivouac' },
  { id: 'insolite', label: 'Pépite insolite hors sentier', shortLabel: 'Insolite' },
  { id: 'autre', label: 'Autre activité', shortLabel: 'Autre' },
] as const;

export type DiscoveryActivityTypeId = (typeof DISCOVERY_ACTIVITY_TYPES)[number]['id'];

export type DiscoveryTrustStatus =
  | 'nouveau'
  | 'verifie_communaute'
  | 'conteste'
  | 'ferme';

export type DiscoveryEditableField =
  | 'name'
  | 'activity_type'
  | 'description'
  | 'location_label'
  | 'price_label'
  | 'price_eur'
  | 'opening_hours'
  | 'website_url'
  | 'phone'
  | 'access_notes'
  | 'duration_min'
  | 'trust_status'
  | 'best_seasons'
  | 'recommended_gear_ids';

export const DISCOVERY_EDITABLE_FIELDS: ReadonlyArray<{
  id: DiscoveryEditableField;
  label: string;
  placeholder: string;
}> = [
  { id: 'name', label: 'Nom de l’activité', placeholder: 'Ex. Bains chauds sauvages de Reykjadalur' },
  { id: 'activity_type', label: 'Type d’activité', placeholder: 'panorama, baignade, cascade…' },
  { id: 'price_label', label: 'Tarif / Prix', placeholder: 'Ex. Gratuit, 15 € / pers, 25–40 €' },
  { id: 'price_eur', label: 'Prix estimé (€)', placeholder: '0, 15, 35…' },
  { id: 'opening_hours', label: 'Horaires & saisons', placeholder: 'Ex. Avr–Oct · 08h30–19h00 ou Accès libre 24h/24' },
  { id: 'website_url', label: 'Site internet / Réservation', placeholder: 'https://…' },
  { id: 'phone', label: 'Téléphone / Contact', placeholder: '+33…' },
  { id: 'duration_min', label: 'Durée sur place (min)', placeholder: '60, 120…' },
  { id: 'location_label', label: 'Lieu / Commune', placeholder: 'Ex. Hveragerði, Islande' },
  { id: 'access_notes', label: 'Accès, parking & conseils', placeholder: 'Sentier 3 km depuis le parking gratuit…' },
  { id: 'description', label: 'Description complète', placeholder: 'Ce qui rend ce lieu unique, ambiance, astuces…' },
  { id: 'trust_status', label: 'Statut terrain', placeholder: 'nouveau | verifie_communaute | conteste | ferme' },
];

export interface DiscoveryActivityAuthor {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface DiscoveryActivityRevision {
  id: string;
  activityId: string;
  authorId: string | null;
  authorName: string;
  fieldName: DiscoveryEditableField;
  oldValue: string | null;
  newValue: string;
  reason: string;
  status: 'proposed' | 'applied' | 'reverted';
  upvotesCount: number;
  downvotesCount: number;
  score: number;
  userVote: -1 | 0 | 1;
  createdAt: string;
  appliedAt: string | null;
}

export interface DiscoveryActivity {
  id: string;
  name: string;
  activityType: DiscoveryActivityTypeId;
  description: string;
  lat: number;
  lon: number;
  locationLabel: string;
  countryCode: string | null;
  priceLabel: string;
  priceEur: number | null;
  openingHours: string;
  websiteUrl: string | null;
  phone: string | null;
  accessNotes: string;
  durationMin: number | null;
  bestSeasons: string[];
  recommendedGearIds: string[];
  tags: string[];
  coverImageUrl: string | null;
  upvotesCount: number;
  downvotesCount: number;
  score: number;
  verificationsCount: number;
  trustStatus: DiscoveryTrustStatus;
  revisionCount: number;
  linkedPostId: string | null;
  createdBy: string | null;
  lastEditedBy: string | null;
  author: DiscoveryActivityAuthor | null;
  userVote: -1 | 0 | 1;
  createdAt: string;
  updatedAt: string;
  revisions?: DiscoveryActivityRevision[];
}

export interface DiscoveryFeedSnapshot {
  kind: 'discovery_activity';
  activity_id: string;
  name: string;
  activity_type: DiscoveryActivityTypeId;
  location_label: string;
  lat: number;
  lon: number;
  price_label: string;
  opening_hours: string;
  website_url?: string | null;
  duration_min?: number | null;
  trust_status?: DiscoveryTrustStatus;
  description?: string;
}

export function activityTypeLabel(type: string): string {
  const found = DISCOVERY_ACTIVITY_TYPES.find((t) => t.id === type);
  return found?.label ?? 'Activité découverte';
}

export function activityTypeShortLabel(type: string): string {
  const found = DISCOVERY_ACTIVITY_TYPES.find((t) => t.id === type);
  return found?.shortLabel ?? 'Activité';
}
