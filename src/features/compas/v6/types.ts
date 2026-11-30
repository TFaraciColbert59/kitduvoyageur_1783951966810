import type { CompasActivity } from '../engine/compasModel';
import type { InventoryMode, InventoryStatus } from '@/features/materiel/domain/inventory';
import type {
  CompasBrainPlanMetadata,
  GearReadinessSnapshot,
  PhysiologySnapshot,
  UserLearningState,
} from './brain/types';

/** Réglages fixés en dur par l'utilisateur via le drawer Réglages. */
export interface CompasHardSettings {
  origin?: string | null;
  destination?: string | null;
  startDate?: string | null; // YYYY-MM-DD
  endDate?: string | null; // YYYY-MM-DD
  durationDays?: number | null;
  partySize?: number | null;
  activity?: CompasActivity | null;
  pace?: 'tranquille' | 'normal' | 'soutenu' | null;
  nights?: 'bivouac' | 'refuge' | 'hebergement' | 'mixte' | null;
  budgetEur?: number | null;
  level?: 'debut' | 'regulier' | 'aguerri' | null;
  carFree?: boolean | null;
  maxPackKg?: number | null;
  wishes?: string[];
  avoid?: string[];
}

/** Hypothèse déduite automatiquement quand une info manquait dans la demande. */
export interface CompasDeduction {
  key:
    | 'destination'
    | 'origin'
    | 'dates'
    | 'duration'
    | 'partySize'
    | 'activity'
    | 'pace'
    | 'nights'
    | 'level'
    | 'budget';
  label: string;
  value: string;
  reason: string;
}

/** Objet d'inventaire de l'utilisateur avec signaux d'usure / entretien / péremption. */
export interface FusionUserGearItem {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  weightG: number | null;
  condition: string | null; // ex. 'neuf' | 'bon' | 'use' | 'a_remplacer' | 'hs'
  status: InventoryStatus | null;
  isLent: boolean;
  maintenanceDueAt: string | null;
  expiryDate: string | null;
  quantity: number;
}

/** Offre matériel d'un abonné / abonnement / membre de club. */
export interface SocialGearListing {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar: string | null;
  relation: 'abonne' | 'abonnement' | 'club';
  clubName?: string | null;
  itemName: string;
  brand: string | null;
  category: string | null;
  weightG: number | null;
  condition: string | null;
  listingMode: Exclude<InventoryMode, 'personnel'>; // 'pret' | 'location' | 'vente'
  priceEur: number | null; // par jour si location, prix total si vente, null si prêt
}

/** Produit boutique LKDV candidat pour un besoin matériel. */
export interface FusionShopCandidate {
  id: string;
  slug: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  weightG: number | null;
  mode: 'achat' | 'location' | 'occasion' | 'enchere' | null;
  priceEur: number | null;
  pricePerDay: number | null;
  image: string | null;
}

/** Envie de voyage implicite extraite des publications, commentaires, carnets ou observations Pokédex. */
export interface TravelerImplicitWish {
  keyword: string;
  label: string;
  source: 'community_post' | 'comment' | 'saved_post' | 'carnet' | 'pokedex';
  excerpt: string;
  confidence: number;
}

/** Profil ADN Voyageur synthétisé à partir de toute l'empreinte LKDV du membre. */
export interface TravelerDnaProfile {
  archetype:
    | 'explorateur_sauvage'
    | 'esthete_contemplatif'
    | 'sportif_engage'
    | 'epicurien_culturel'
    | 'polyvalent';
  implicitWishes: TravelerImplicitWish[];
  practicedSports: CompasActivity[];
  pokedexAffinities: {
    kingdoms: string[];
    recentSpecies: string[];
    observedCount: number;
  };
  kalmanPace: {
    flatKmh: number;
    climbMPerHour: number;
    enduranceIndex: number;
  } | null;
  preferredBiomes: string[];
  dnaSignatureHash: string;
  summaryLine: string;
}

/** Chapitre géographique pour les longs itinéraires (> 14j ou multi-pays). */
export interface CompasTripChapter {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  countryCode: string | null;
  startDay: number;
  endDay: number;
  centerLat: number;
  centerLon: number;
  theme?: string | null;
}

/** Proposition de prolongation d'aventure pré-calculée en fin de parcours. */
export interface CompasProlongationProposal {
  title: string;
  nextDestination: string;
  suggestedDays: number;
  startFromPlace: string;
  startLat: number;
  startLon: number;
  nextStartDate: string;
  estimatedBudgetEur: number;
  reason: string;
  prompt: string;
}

/** Alternative basculable en 1 tap pour une réservation d'étape (bivouac 0 € / calibré / confort). */
export interface CompasBookingAlternative {
  id: string;
  tier: 'eco_bivouac' | 'calibrated' | 'comfort_gem';
  label: string;
  title: string;
  subtitle: string;
  amountEur: number;
  stayKind?: 'bivouac' | 'refuge' | 'hebergement';
  lat?: number | null;
  lon?: number | null;
}

/** Contexte fusionnel complet de l'utilisateur (même les signaux invisibles). */
export interface UserFusionContext {
  userId: string | null;
  displayName: string | null;
  homeCity: string | null;
  homeCountryCode: string | null;
  inferredProfile: 'touriste' | 'polyvalent' | 'aventurier';
  inferredLevel: 'debut' | 'regulier' | 'aguerri';
  favoriteActivities: CompasActivity[];
  recentDestinations: string[];
  clubNames: string[];
  inventory: FusionUserGearItem[];
  socialListings: SocialGearListing[];
  shopCatalog: FusionShopCandidate[];
  /** Enrichissement Compas Brain V6 (Explorer v2 + Kit Studio + Carnets + Online Learner). */
  physiology?: PhysiologySnapshot;
  gearSummary?: GearReadinessSnapshot;
  carnetsCount?: number;
  learningState?: UserLearningState;
  /** Empreinte profonde ADN Voyageur et identifiants du cercle proche. */
  dna?: TravelerDnaProfile;
  circleUserIds?: string[];
  clubIds?: string[];
}

export type FusionGearResolutionStatus =
  | 'owned_ok'
  | 'owned_worn'
  | 'owned_maintenance'
  | 'owned_expired'
  | 'owned_lent_out'
  | 'missing';

/** Ligne du sac intelligent avec résolution explicite (inventaire + usure + abonnés + boutique). */
export interface FusionKitItem {
  id: string;
  name: string;
  category: string;
  priority: 'essentiel' | 'recommande' | 'confort';
  weightG: number | null;
  quantity: number;
  packed: boolean;
  /** Membre de la cordée qui porte cet objet (matériel collectif). */
  assignedTo?: string | null;
  status: FusionGearResolutionStatus;
  ownedItemName: string | null;
  ownedCondition: string | null;
  alertMessage: string | null;
  socialOffers: SocialGearListing[];
  shopOffer: FusionShopCandidate | null;
  /** Explication explicite en français naturel ("Tes bâtons sont usés → Lucas (abonné) en prête une paire"). */
  explicitRecommendation: string | null;
}

/** Recommandation personnalisée affichée au-dessus de l'invite de message. */
export interface PersonalizedRecommendation {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  reasonTag: string;
  activity: CompasActivity;
  durationDays: number;
  estimatedBudgetEur: number;
  tone: 'nature' | 'city' | 'mountain' | 'coast';
}

export type CompasRouteSegmentMode = 'trail' | 'bike' | 'car' | 'train' | 'ferry' | 'flight';

export interface CompasRouteSegment {
  mode: CompasRouteSegmentMode;
  coordinates: [number, number][];
}

/** Étape jour par jour du dossier vivant. */
export interface CompasV6Day {
  day: number;
  date: string | null;
  title: string;
  from: string | null;
  to: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
  elevationGainM: number | null;
  move: string;
  stayName: string | null;
  stayAlternatives?: string[];
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  stayPriceEur: number | null;
  notes: string | null;
  chapterId?: string | null;
  countryCode?: string | null;
  dnaReason?: string | null;
  dnaSourceTag?: string | null;
  petitPlaisir?: string | null;
}

export interface CompasV6DayWeather {
  day: number;
  date: string;
  minC: number;
  maxC: number;
  precipMm: number | null;
  windKmh: number | null;
  code: number;
}

export interface CompasV6MapPoi {
  id: string;
  name: string;
  category: 'water' | 'shelter' | 'lodging' | 'transit' | 'other';
  lat: number;
  lon: number;
}

export interface CompasV6BudgetLine {
  id: string;
  category: 'transport' | 'hebergement' | 'repas' | 'materiel' | 'activites' | 'divers';
  label: string;
  amountEur: number;
  perPersonEur: number;
  detail: string | null;
  /** Personne ou mode d'imputation ('Partagé', 'Moi', ou nom d'un membre du groupe). */
  assignedTo?: string | null;
}

export interface CompasV6BookingOffer {
  id: string;
  vertical: 'flight' | 'car' | 'activity' | 'hotel' | 'bivouac' | 'gear';
  provider: string;
  providerReference?: string | null;
  title: string;
  subtitle: string;
  amountEur: number;
  currency: string;
  date: string | null;
  bookableInApp: boolean;
  externalUrl?: string | null;
  checkoutChannel?: 'nuitee_sdk' | 'in_app_sheet' | 'lkdv_shop';
  morLabel?: string | null;
  imageUrl?: string | null;
  stars?: number | null;
  rating?: number | null;
  dayNumber?: number | null;
  chapterId?: string | null;
  provenanceBadge?: string | null;
  alternatives?: CompasBookingAlternative[];
  selectedAlternativeId?: string | null;
}

/** Plan complet Compas V6 renvoyé par le pipeline SSE et persisté dans `trips`. */
export interface CompasV6Plan {
  tripId: string | null;
  tripSlug: string | null;
  persisted: boolean;
  prompt: string;
  title: string;
  origin: string;
  destination: string;
  countryCode: string | null;
  startDate: string;
  endDate: string;
  durationDays: number;
  partySize: number;
  activity: CompasActivity;
  pace: 'tranquille' | 'normal' | 'soutenu';
  nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte';
  level: 'debut' | 'regulier' | 'aguerri';
  carFree: boolean;
  profileAdaptedAs: 'touriste' | 'polyvalent' | 'aventurier';
  usedAi: boolean;
  deductions: CompasDeduction[];
  highlights: string[];
  days: CompasV6Day[];
  kit: FusionKitItem[];
  budgetLines: CompasV6BudgetLine[];
  totalBudgetEur: number;
  budgetPerPersonEur: number;
  targetBudgetEur?: number | null;
  budgetAlert?: string | null;
  bookings: CompasV6BookingOffer[];
  weatherSummary: string;
  dayWeather?: CompasV6DayWeather[];
  routeGeojson?: { type: 'LineString'; coordinates: [number, number][] } | null;
  /** Tronçons typés par mode de déplacement (trail, bike, car, train, ferry, flight). */
  routeSegments?: CompasRouteSegment[] | null;
  mapPois?: CompasV6MapPoi[];
  formalities: string[];
  safetyNotes: string[];
  biomechanics?: {
    engineUsed: 'rust_wasm_local' | 'ts_parity_local';
    computeTimeMs: number;
    totalDurationMin: number;
    packPenaltyMin: number;
    totalKcal: number;
    packWeightKg: number;
  } | null;
  /** Sortie certifiée Compas Brain V6 (invariants, fatigue couplée, Plans B, copilote). */
  brain?: CompasBrainPlanMetadata | null;
  chapters?: CompasTripChapter[];
  prolongation?: CompasProlongationProposal | null;
  dnaDigest?: Pick<
    TravelerDnaProfile,
    'archetype' | 'implicitWishes' | 'practicedSports' | 'summaryLine'
  > | null;
  generatedAt: string;
}

export type CompasSseEvent =
  | { type: 'stage'; stage: 1 | 2 | 3 | 4 | 5; label: string; detail: string }
  | { type: 'deductions'; deductions: CompasDeduction[] }
  | {
      type: 'destination_locked';
      destination: string;
      countryCode: string | null;
      lat: number;
      lon: number;
    }
  | {
      type: 'route_ready';
      destination: string;
      days: CompasV6Day[];
      routeGeojson: { type: 'LineString'; coordinates: [number, number][] } | null;
    }
  | { type: 'fusion_stats'; ownedCount: number; wornCount: number; socialOfferCount: number }
  | { type: 'done'; plan: CompasV6Plan }
  | { type: 'error'; message: string };
