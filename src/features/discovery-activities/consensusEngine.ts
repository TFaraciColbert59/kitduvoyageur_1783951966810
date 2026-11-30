import type {
  DiscoveryEditableField,
  DiscoveryTrustStatus,
} from './types';

/**
 * Moteur pur de consensus Wikipédia × Reddit pour les Activités Découverte LKDV.
 *
 * Règles transparentes et déterministes :
 * 1. Une modification sur un champ vide, ou faite par le créateur d'origine, ou une mise à jour
 *    mineure non conflictuelle est appliquée immédiatement (`applied`) tout en restant 100 %
 *    traçable & votable (réversible si la communauté vote contre : `score <= -2`).
 * 2. Une modification communautaire qui remplace une info existante déjà vérifiée passe par
 *    `proposed` et est automatiquement promue en `applied` dès `score >= 2` (+2 net),
 *    ou marquée `reverted` dès `score <= -2`.
 * 3. Le statut de confiance de la fiche (`trust_status`) évolue automatiquement selon les votes
 *    Reddit : `score >= 3` → `verifie_communaute` ; `score <= -3` → `conteste` (sauf si `ferme`).
 */

export const REVISION_AUTO_APPLY_SCORE = 2;
export const REVISION_AUTO_REVERT_SCORE = -2;
export const ACTIVITY_VERIFIED_SCORE = 3;
export const ACTIVITY_CONTESTED_SCORE = -3;

export function shouldApplyRevisionImmediately(params: {
  isCreator: boolean;
  oldValue: string | null | undefined;
  activityTrustStatus: DiscoveryTrustStatus;
  fieldName: DiscoveryEditableField;
}): boolean {
  const { isCreator, oldValue, activityTrustStatus, fieldName } = params;
  // Un changement vers 'ferme' sur une fiche vérifiée exige le consensus communautaire (+2)
  if (fieldName === 'trust_status' && activityTrustStatus === 'verifie_communaute' && !isCreator) {
    return false;
  }
  const hadValue = Boolean(oldValue && oldValue.trim().length > 0 && oldValue.trim() !== 'Accès libre');
  // Champ vide, fiche encore 'nouveau', ou créateur initial -> Wiki instantané (réversible par votes)
  if (isCreator || !hadValue || activityTrustStatus === 'nouveau') {
    return true;
  }
  return false;
}

export function evaluateRevisionConsensus(params: {
  currentStatus: 'proposed' | 'applied' | 'reverted';
  score: number;
}): {
  nextStatus: 'proposed' | 'applied' | 'reverted';
  shouldApplyField: boolean;
  shouldRevertField: boolean;
} {
  const { currentStatus, score } = params;

  if (currentStatus === 'proposed' && score >= REVISION_AUTO_APPLY_SCORE) {
    return { nextStatus: 'applied', shouldApplyField: true, shouldRevertField: false };
  }
  if (currentStatus === 'applied' && score <= REVISION_AUTO_REVERT_SCORE) {
    return { nextStatus: 'reverted', shouldApplyField: false, shouldRevertField: true };
  }
  if (currentStatus === 'proposed' && score <= REVISION_AUTO_REVERT_SCORE) {
    return { nextStatus: 'reverted', shouldApplyField: false, shouldRevertField: false };
  }
  return { nextStatus: currentStatus, shouldApplyField: false, shouldRevertField: false };
}

export function computeActivityTrustStatus(params: {
  currentStatus: DiscoveryTrustStatus;
  score: number;
  appliedRevisionsCount: number;
}): DiscoveryTrustStatus {
  const { currentStatus, score, appliedRevisionsCount } = params;
  if (currentStatus === 'ferme') return 'ferme';
  if (score <= ACTIVITY_CONTESTED_SCORE) return 'conteste';
  if (score >= ACTIVITY_VERIFIED_SCORE || (score >= 2 && appliedRevisionsCount >= 2)) {
    return 'verifie_communaute';
  }
  return 'nouveau';
}

export function sanitizeWebsiteUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Convertit une nouvelle valeur texte de révision en patch SQL typé sur `discovery_activities`. */
export function buildActivityColumnPatch(
  fieldName: DiscoveryEditableField,
  rawValue: string
): Record<string, unknown> | null {
  const trimmed = rawValue.trim();
  switch (fieldName) {
    case 'name':
      return trimmed.length >= 2 ? { name: trimmed.slice(0, 140) } : null;
    case 'activity_type':
      return { activity_type: trimmed };
    case 'description':
      return { description: trimmed.slice(0, 2000) };
    case 'location_label':
      return { location_label: trimmed.slice(0, 180) };
    case 'price_label':
      return { price_label: (trimmed || 'Gratuit').slice(0, 80) };
    case 'price_eur': {
      if (!trimmed) return { price_eur: null };
      const num = Number(trimmed.replace(',', '.').replace(/[^0-9.]/g, ''));
      return Number.isFinite(num) && num >= 0 && num <= 50000 ? { price_eur: Number(num.toFixed(2)) } : null;
    }
    case 'opening_hours':
      return { opening_hours: (trimmed || 'Accès libre').slice(0, 160) };
    case 'website_url': {
      if (!trimmed) return { website_url: null };
      const clean = sanitizeWebsiteUrl(trimmed);
      return clean ? { website_url: clean } : null;
    }
    case 'phone':
      return { phone: trimmed ? trimmed.slice(0, 50) : null };
    case 'access_notes':
      return { access_notes: trimmed.slice(0, 600) };
    case 'duration_min': {
      if (!trimmed) return { duration_min: null };
      const n = Math.round(Number(trimmed.replace(/[^0-9]/g, '')));
      return Number.isFinite(n) && n >= 5 && n <= 1440 ? { duration_min: n } : null;
    }
    case 'trust_status':
      return ['nouveau', 'verifie_communaute', 'conteste', 'ferme'].includes(trimmed)
        ? { trust_status: trimmed }
        : null;
    case 'best_seasons': {
      const list = trimmed
        .split(/[,;|]/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => ['printemps', 'ete', 'automne', 'hiver'].includes(s));
      return { best_seasons: list.length > 0 ? Array.from(new Set(list)) : ['printemps', 'ete', 'automne'] };
    }
    case 'recommended_gear_ids': {
      const list = trimmed
        .split(/[,;|]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);
      return { recommended_gear_ids: Array.from(new Set(list)) };
    }
    default:
      return null;
  }
}
