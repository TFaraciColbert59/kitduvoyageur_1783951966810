import type { CapsuleKind, CapsuleTrustTier } from '../cortex/types';

export interface System0CapsuleRecord {
  id: string;
  agentId: string;
  capsuleKind: CapsuleKind;
  scopeKey: string;
  trustTier: CapsuleTrustTier;
  alpha: number;
  beta: number;
  trustScore: number;
  compiledPayload: Record<string, unknown>;
  sourceModel: string;
  tokensSavedCount: number;
  createdAtMs: number;
  lastUsedAtMs: number;
  voterDedupWindowMs: Record<string, number>;
}

export type NaturalSelectionOutcome =
  | 'applied'
  | 'ignored'
  | 'field_confirmed'
  | 'field_contradicted'
  | 'community_up'
  | 'community_down';

const DEDUP_WINDOW_MS = 30 * 86_400_000;

const DELTA_BY_OUTCOME: Record<NaturalSelectionOutcome, { dAlpha: number; dBeta: number }> = {
  applied: { dAlpha: 1.0, dBeta: 0 },
  field_confirmed: { dAlpha: 1.5, dBeta: 0 },
  community_up: { dAlpha: 1.0, dBeta: 0 },
  ignored: { dAlpha: 0, dBeta: 0.8 },
  community_down: { dAlpha: 0, dBeta: 1.2 },
  field_contradicted: { dAlpha: 0, dBeta: 2.5 },
};

/**
 * Borne inférieure de crédibilité Bêta-Binomiale à 90 % (z = 1.28).
 * Empêche une capsule testée une seule fois d'obtenir une confiance artificielle de 1.0.
 */
export function computeBetaLowerBound90(alpha: number, beta: number): number {
  const a = Math.max(0.1, alpha);
  const b = Math.max(0.1, beta);
  const sum = a + b;
  const mean = a / sum;
  const std = Math.sqrt((a * b) / (sum * sum * (sum + 1)));
  return Math.round(Math.max(0, Math.min(1, mean - 1.28 * std)) * 10000) / 10000;
}

export function resolveTrustTier(alpha: number, beta: number, score: number): CapsuleTrustTier {
  const totalEvidence = alpha + beta;
  if (score < 0.4 && totalEvidence >= 5) return 'deprecated';
  if (totalEvidence >= 15 && score >= 0.82) return 'gold_offline';
  if (totalEvidence >= 6 && score >= 0.72) return 'verified';
  return 'probation';
}

export function createInitialCapsuleState(params: {
  id: string;
  agentId: string;
  capsuleKind: CapsuleKind;
  scopeKey: string;
  compiledPayload: Record<string, unknown>;
  sourceModel?: string;
  nowMs?: number;
}): System0CapsuleRecord {
  const alpha = 2.0;
  const beta = 1.0;
  const trustScore = computeBetaLowerBound90(alpha, beta);
  const now = params.nowMs ?? Date.now();
  return {
    id: params.id,
    agentId: params.agentId,
    capsuleKind: params.capsuleKind,
    scopeKey: params.scopeKey,
    trustTier: 'probation',
    alpha,
    beta,
    trustScore,
    compiledPayload: params.compiledPayload,
    sourceModel: params.sourceModel ?? 'deterministic',
    tokensSavedCount: 0,
    createdAtMs: now,
    lastUsedAtMs: now,
    voterDedupWindowMs: {},
  };
}

/**
 * Applique un retour terrain (clic 1-tap, GPS réel, dépenses, vote) avec déduplication
 * anti-empoisonnement (1 vote par utilisateur / capsule / 30 jours).
 */
export function applyNaturalSelectionFeedback(
  capsule: System0CapsuleRecord,
  feedback: {
    userId: string;
    outcome: NaturalSelectionOutcome;
    nowMs?: number;
  }
): { capsule: System0CapsuleRecord; deduped: boolean } {
  const now = feedback.nowMs ?? Date.now();
  const prevVoteAt = capsule.voterDedupWindowMs[feedback.userId];
  if (typeof prevVoteAt === 'number' && now - prevVoteAt < DEDUP_WINDOW_MS) {
    return { capsule, deduped: true };
  }

  const delta = DELTA_BY_OUTCOME[feedback.outcome];
  const nextAlpha = Math.round((capsule.alpha + delta.dAlpha) * 1000) / 1000;
  const nextBeta = Math.round((capsule.beta + delta.dBeta) * 1000) / 1000;
  const nextScore = computeBetaLowerBound90(nextAlpha, nextBeta);
  const nextTier = resolveTrustTier(nextAlpha, nextBeta, nextScore);

  return {
    deduped: false,
    capsule: {
      ...capsule,
      alpha: nextAlpha,
      beta: nextBeta,
      trustScore: nextScore,
      trustTier: nextTier,
      lastUsedAtMs: now,
      voterDedupWindowMs: {
        ...capsule.voterDedupWindowMs,
        [feedback.userId]: now,
      },
    },
  };
}
