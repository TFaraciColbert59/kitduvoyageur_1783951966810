import 'server-only';

import { createClient } from '@/lib/supabase/server';
import { getServiceSupabase } from '@/lib/ai/serviceClient';
import {
  buildExplorerTwinV1,
  type BuildExplorerTwinInput,
  type TwinSessionSample,
} from '../cortex/twinBuilder';
import type { ExplorerTwinV1 } from '../cortex/types';
import {
  computeBetaLowerBound90,
  resolveTrustTier,
} from '../capsules/naturalSelection';
import type { ProactiveProposal } from '../proposals/proposalEngine';

const TWIN_TTL_MS = 6 * 3_600_000;

function mapSourceOrigin(raw: unknown): TwinSessionSample['sourceOrigin'] {
  const s = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (s.includes('strava')) return 'strava_api';
  if (s.includes('garmin')) return 'garmin_fit';
  if (s.includes('coros')) return 'coros_fit';
  if (s.includes('suunto')) return 'suunto_fit';
  if (s.includes('health')) return 'healthkit';
  if (s.includes('gpx')) return 'gpx_import';
  if (s.includes('manual')) return 'manual';
  return 'lkdv_native';
}

/**
 * Résout l'utilisateur connecté depuis les cookies SSR Supabase (jamais en erreur hors-contexte).
 */
export async function getAuthenticatedCortexUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Lit le Jumeau Numérique depuis `public.cortex_explorer_twins`, ou le reconstruit
 * depuis les vraies tables Supabase (`hike_sessions`, `club_members`, `pokedex_observations`)
 * puis le persiste. Zéro donnée santé Art. 9 ; séparation Strava stricte.
 */
export async function loadOrBuildExplorerTwinDb(
  userId: string,
  fallback: Omit<BuildExplorerTwinInput, 'userId' | 'sessions'>
): Promise<{ twin: ExplorerTwinV1; source: 'db_cached' | 'db_built' | 'fallback' }> {
  const db = getServiceSupabase();
  if (!db) {
    return {
      twin: buildExplorerTwinV1({ ...fallback, userId, sessions: [] }),
      source: 'fallback',
    };
  }

  try {
    const { data: cached } = await db
      .from('cortex_explorer_twins')
      .select('twin_payload, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (
      cached?.twin_payload &&
      typeof cached.updated_at === 'string' &&
      Date.now() - new Date(cached.updated_at).getTime() < TWIN_TTL_MS
    ) {
      return { twin: cached.twin_payload as ExplorerTwinV1, source: 'db_cached' };
    }

    const [activityRes, hikeRes, gearRes, profileRes, clubsRes, pokedexRes] = await Promise.all([
      db
        .from('activity_sessions')
        .select('distance_m, elev_gain_m, moving_s, source_origin')
        .eq('user_id', userId)
        .gt('distance_m', 0)
        .order('created_at', { ascending: false })
        .limit(40),
      db
        .from('hike_sessions')
        .select('distance_km, elevation_gain_m, duration_seconds')
        .eq('user_id', userId)
        .gt('distance_km', 0)
        .order('created_at', { ascending: false })
        .limit(40),
      db
        .from('product_ownership')
        .select('weight_g, condition, maintenance_due_at')
        .eq('user_id', userId)
        .limit(80),
      db
        .from('user_profiles')
        .select('level')
        .eq('id', userId)
        .maybeSingle(),
      db
        .from('club_members')
        .select('clubs(name)')
        .eq('user_id', userId)
        .limit(12),
      db
        .from('pokedex_observations')
        .select('kingdom')
        .eq('user_id', userId)
        .limit(30),
    ]);

    if (activityRes.error) {
      console.warn('[cortex/twin] activity_sessions:', activityRes.error.message);
    }
    if (hikeRes.error) {
      console.warn('[cortex/twin] hike_sessions:', hikeRes.error.message);
    }

    const activitySamples: TwinSessionSample[] = (activityRes.data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        sourceOrigin: mapSourceOrigin(r.source_origin),
        distanceKm: Number(r.distance_m ?? 0) / 1000,
        elevationGainM: Number(r.elev_gain_m ?? 0),
        durationMin: Number(r.moving_s ?? 0) / 60,
      };
    });

    const hikeSamples: TwinSessionSample[] = (hikeRes.data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        sourceOrigin: 'lkdv_native',
        distanceKm: Number(r.distance_km ?? 0),
        elevationGainM: Number(r.elevation_gain_m ?? 0),
        durationMin: Number(r.duration_seconds ?? 0) / 60,
      };
    });

    const sessions: TwinSessionSample[] =
      activitySamples.length > 0 ? activitySamples : hikeSamples;

    const gearRows = (gearRes.data ?? []) as Array<{
      weight_g?: number | null;
      condition?: string | null;
      maintenance_due_at?: string | null;
    }>;
    const totalGearG = gearRows.reduce((sum, g) => sum + Math.max(0, Number(g.weight_g ?? 0)), 0);
    const nowMs = Date.now();
    const criticalWearAlerts = gearRows.filter((g) => {
      const cond = String(g.condition ?? '').toLowerCase();
      const due = g.maintenance_due_at ? new Date(g.maintenance_due_at).getTime() <= nowMs : false;
      return due || cond.includes('use') || cond.includes('worn') || cond.includes('remplac');
    }).length;

    const gearSummary =
      gearRows.length > 0
        ? {
            basePackKg: Number(Math.max(2.5, Math.min(22, totalGearG / 1000 || fallback.gearSummary.basePackKg)).toFixed(1)),
            sleepingBagComfortC: fallback.gearSummary.sleepingBagComfortC,
            criticalWearAlerts,
          }
        : fallback.gearSummary;

    const rawLevel = Number((profileRes.data as { level?: number } | null)?.level ?? 0);
    const resolvedLevel: BuildExplorerTwinInput['level'] =
      rawLevel >= 15 ? 'expert' : rawLevel >= 7 ? 'regulier' : rawLevel >= 1 ? 'debutant' : fallback.level;

    const clubNames = (clubsRes.data ?? [])
      .map((r) => {
        const club = (r as { clubs?: { name?: string } | null }).clubs;
        return typeof club?.name === 'string' ? club.name : '';
      })
      .filter(Boolean);

    const kingdoms = (pokedexRes.data ?? [])
      .map((r) => String((r as Record<string, unknown>).kingdom ?? '').trim())
      .filter(Boolean);

    const twin = buildExplorerTwinV1({
      ...fallback,
      userId,
      level: resolvedLevel,
      sessions,
      gearSummary,
      clubs: clubNames.length > 0 ? clubNames : fallback.clubs,
      pokedexKingdoms: kingdoms.length > 0 ? kingdoms : fallback.pokedexKingdoms,
    });

    await db.from('cortex_explorer_twins').upsert(
      {
        user_id: userId,
        twin_version: 1,
        twin_payload: twin,
        etag: `v1_${Date.now().toString(36)}`,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    return { twin, source: 'db_built' };
  } catch {
    return {
      twin: buildExplorerTwinV1({ ...fallback, userId, sessions: [] }),
      source: 'fallback',
    };
  }
}

/**
 * Enregistre les propositions proactives 1-tap dans `public.cortex_proactive_proposals`
 * avec déduplication sur `(user_id, surface, headline)` pour éviter tout doublon `pending`.
 */
export async function persistProactiveProposalsDb(
  userId: string,
  proposals: readonly ProactiveProposal[]
): Promise<number> {
  const db = getServiceSupabase();
  if (!db || proposals.length === 0) return 0;

  try {
    const nowIso = new Date().toISOString();
    const { data: existing } = await db
      .from('cortex_proactive_proposals')
      .select('surface, headline')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .gt('expires_at', nowIso);

    const existingKeys = new Set(
      (existing ?? []).map((r) => `${String((r as Record<string, unknown>).surface)}::${String((r as Record<string, unknown>).headline)}`)
    );

    const rows = proposals
      .map((p) => {
        const safeSurface = p.surface === 'admin' ? 'hub' : p.surface;
        return {
          user_id: userId,
          surface: safeSurface,
          target_entity_type: p.targetEntityType,
          target_entity_id:
            p.targetEntityId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.targetEntityId)
              ? p.targetEntityId
              : null,
          agent_ids: p.agentIds,
          priority: p.priority,
          headline: p.headline,
          impact_summary: p.impactSummary,
          action_patch: p.actionPatch,
          status: 'pending',
          expires_at: p.expiresAtIso,
        };
      })
      .filter((r) => !existingKeys.has(`${r.surface}::${r.headline}`));

    if (rows.length === 0) return 0;

    const { error } = await db.from('cortex_proactive_proposals').insert(rows);
    return error ? 0 : rows.length;
  } catch {
    return 0;
  }
}

/**
 * Liste les propositions proactives `pending` non expirées de l'utilisateur connecté.
 */
export async function listPendingProposalsDb(
  userId: string,
  surface?: string
): Promise<ProactiveProposal[]> {
  const db = getServiceSupabase();
  if (!db) return [];

  try {
    const nowIso = new Date().toISOString();
    let query = db
      .from('cortex_proactive_proposals')
      .select(
        'id, user_id, surface, target_entity_type, target_entity_id, agent_ids, priority, headline, impact_summary, action_patch, capsule_id, status, created_at, resolved_at, expires_at'
      )
      .eq('user_id', userId)
      .eq('status', 'pending')
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(6);

    if (surface) {
      query = query.eq('surface', surface);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        surface: String(r.surface) as ProactiveProposal['surface'],
        targetEntityType: String(r.target_entity_type) as ProactiveProposal['targetEntityType'],
        targetEntityId: r.target_entity_id ? String(r.target_entity_id) : null,
        agentIds: Array.isArray(r.agent_ids) ? (r.agent_ids as ProactiveProposal['agentIds']) : [],
        priority: String(r.priority) as ProactiveProposal['priority'],
        headline: String(r.headline),
        impactSummary: String(r.impact_summary),
        actionPatch: (r.action_patch && typeof r.action_patch === 'object' ? r.action_patch : {}) as Record<string, unknown>,
        capsuleId: r.capsule_id ? String(r.capsule_id) : null,
        status: String(r.status) as ProactiveProposal['status'],
        createdAtIso: String(r.created_at),
        resolvedAtIso: r.resolved_at ? String(r.resolved_at) : null,
        expiresAtIso: String(r.expires_at),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Met à jour la décision 1-tap (`applied` / `ignored`) dans `cortex_proactive_proposals`
 * uniquement si `proposalId` est un UUID valide en statut `pending` appartenant à `userId`.
 * La sélection naturelle Bêta-Binomiale sur `cortex_system0_capsules` n'est appliquée
 * que via le `capsule_id` réellement rattaché côté base (anti-empoisonnement strict).
 */
export async function resolveProposalDecisionDb(params: {
  userId: string;
  proposalId: string;
  decision: 'applied' | 'ignored';
}): Promise<{ persisted: boolean; capsuleUpdated: boolean }> {
  const db = getServiceSupabase();
  if (!db) return { persisted: false, capsuleUpdated: false };

  let persisted = false;
  let capsuleUpdated = false;

  try {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.proposalId)) {
      return { persisted: false, capsuleUpdated: false };
    }

    const { data: updatedProposal, error } = await db
      .from('cortex_proactive_proposals')
      .update({ status: params.decision, resolved_at: new Date().toISOString() })
      .eq('id', params.proposalId)
      .eq('user_id', params.userId)
      .eq('status', 'pending')
      .select('id, capsule_id')
      .maybeSingle();

    if (error || !updatedProposal) {
      return { persisted: false, capsuleUpdated: false };
    }
    persisted = true;

    const linkedCapsuleId = updatedProposal.capsule_id ? String(updatedProposal.capsule_id) : null;
    if (linkedCapsuleId) {
      const { data: cap } = await db
        .from('cortex_system0_capsules')
        .select('id, alpha, beta')
        .eq('id', linkedCapsuleId)
        .maybeSingle();

      if (cap) {
        const nextAlpha = Number(cap.alpha) + (params.decision === 'applied' ? 1.0 : 0);
        const nextBeta = Number(cap.beta) + (params.decision === 'ignored' ? 0.8 : 0);
        const nextScore = computeBetaLowerBound90(nextAlpha, nextBeta);
        const nextTier = resolveTrustTier(nextAlpha, nextBeta, nextScore);
        const { error: capErr } = await db
          .from('cortex_system0_capsules')
          .update({
            alpha: nextAlpha,
            beta: nextBeta,
            trust_score: nextScore,
            trust_tier: nextTier,
            last_used_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', cap.id);
        capsuleUpdated = !capErr;
      }
    }
  } catch {
    // Graceful degradation
  }

  return { persisted, capsuleUpdated };
}

/**
 * Exécute la consolidation nocturne 100 % déterministe sur `cortex_system0_capsules`,
 * `cortex_proactive_proposals` et `cortex_geo_cells_cache` (0 appel LLM).
 */
export async function runNightlySleepDb(): Promise<{
  dbConnected: boolean;
  purgedStaleProbationDb: number;
  expiredProposalsMarked: number;
  purgedExpiredGeoCellsDb: number;
}> {
  const db = getServiceSupabase();
  if (!db) {
    return {
      dbConnected: false,
      purgedStaleProbationDb: 0,
      expiredProposalsMarked: 0,
      purgedExpiredGeoCellsDb: 0,
    };
  }

  try {
    const cutoff30d = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const nowIso = new Date().toISOString();

    const [{ data: purged }, { data: expired }, { data: purgedGeo }] = await Promise.all([
      db
        .from('cortex_system0_capsules')
        .delete()
        .eq('trust_tier', 'probation')
        .lt('last_used_at', cutoff30d)
        .select('id'),
      db
        .from('cortex_proactive_proposals')
        .update({ status: 'expired' })
        .eq('status', 'pending')
        .lt('expires_at', nowIso)
        .select('id'),
      db
        .from('cortex_geo_cells_cache')
        .delete()
        .lt('expires_at', nowIso)
        .select('cell_key'),
    ]);

    return {
      dbConnected: true,
      purgedStaleProbationDb: purged?.length ?? 0,
      expiredProposalsMarked: expired?.length ?? 0,
      purgedExpiredGeoCellsDb: purgedGeo?.length ?? 0,
    };
  } catch {
    return {
      dbConnected: false,
      purgedStaleProbationDb: 0,
      expiredProposalsMarked: 0,
      purgedExpiredGeoCellsDb: 0,
    };
  }
}

export type System0CapsuleKind =
  | 'intent_pattern'
  | 'budget_matrix'
  | 'gear_recipe'
  | 'activity_gem_pack'
  | 'moderation_filter'
  | 'weather_micro_rule'
  | 'regulation_brief'
  | 'route_corridor_template';

const FR_STOP_WORDS = new Set([
  'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'en', 'dans', 'pour', 'avec',
  'sur', 'au', 'aux', 'a', 'et', 'ou', 'mon', 'ma', 'mes', 'je', 'veux', 'faire',
  'aller', 'partir', 'vers', 'chez', 'par', 'sans', 'd', 'l',
]);

/**
 * Construit une clé canonique 100 % anonyme (zéro PII) pour la mise en cache System 0
 * des intentions Compas. Retire les stop-words FR et trie les tokens uniques pour
 * maximiser le taux de HIT entre formulations équivalentes.
 */
export function normalizeIntentScopeKey(prompt: string, durationDays?: number | null): string | null {
  const trimmed = prompt.trim();
  if (trimmed.length < 4 || trimmed.length > 140) return null;
  if (/@|\+?\d{8,}/.test(trimmed)) return null;

  const rawTokens = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !FR_STOP_WORDS.has(t));

  const canonicalTokens = Array.from(new Set(rawTokens)).sort().slice(0, 12);
  const canonical = canonicalTokens.join('_').slice(0, 96);

  if (canonical.length < 4) return null;
  const daysTag = typeof durationDays === 'number' && durationDays > 0 ? `:d${durationDays}` : '';
  return `intent:v1:${canonical}${daysTag}`;
}

/**
 * Lit une capsule System 0 vérifiée (`verified` ou `gold_offline`) dans `cortex_system0_capsules`.
 * En cas de HIT, incrémente `tokens_saved_count` et `last_used_at` (0 appel LLM).
 */
export async function lookupSystem0CapsuleDb<T = Record<string, unknown>>(
  scopeKey: string,
  tokensSavedEstimate = 550
): Promise<{ hit: true; capsuleId: string; trustTier: string; payload: T } | { hit: false }> {
  const db = getServiceSupabase();
  if (!db || !scopeKey) return { hit: false };

  try {
    const { data, error } = await db
      .from('cortex_system0_capsules')
      .select('id, trust_tier, compiled_payload, tokens_saved_count, expires_at')
      .eq('scope_key', scopeKey)
      .in('trust_tier', ['verified', 'gold_offline'])
      .maybeSingle();

    if (error || !data) return { hit: false };
    if (data.expires_at && new Date(String(data.expires_at)).getTime() < Date.now()) {
      return { hit: false };
    }

    const nextSaved = Number(data.tokens_saved_count ?? 0) + Math.max(0, Math.round(tokensSavedEstimate));
    void db
      .from('cortex_system0_capsules')
      .update({
        tokens_saved_count: nextSaved,
        last_used_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.id);

    return {
      hit: true,
      capsuleId: String(data.id),
      trustTier: String(data.trust_tier),
      payload: data.compiled_payload as T,
    };
  } catch {
    return { hit: false };
  }
}

/**
 * Distille automatiquement un résultat Système 2 (LLM) en capsule Système 0 dans Supabase.
 * - Première observation : création en `probation` (`alpha=2, beta=1`).
 * - Observations suivantes concordantes : renforcement Bêta-Binomial (`alpha += 1.0`),
 *   permettant la promotion naturelle `probation -> verified -> gold_offline`.
 */
export async function distillSystem0CapsuleDb(params: {
  scopeKey: string;
  agentId: string;
  capsuleKind: System0CapsuleKind;
  compiledPayload: Record<string, unknown>;
  sourceModel: string;
  ttlDays?: number;
}): Promise<{ distilled: boolean; trustTier?: string }> {
  const db = getServiceSupabase();
  if (!db || !params.scopeKey) return { distilled: false };

  try {
    const nowIso = new Date().toISOString();
    const expiresAt =
      typeof params.ttlDays === 'number' && params.ttlDays > 0
        ? new Date(Date.now() + params.ttlDays * 86_400_000).toISOString()
        : null;

    const { data: existing } = await db
      .from('cortex_system0_capsules')
      .select('id, alpha, beta')
      .eq('scope_key', params.scopeKey)
      .maybeSingle();

    if (existing) {
      const nextAlpha = Number(existing.alpha ?? 2) + 1.0;
      const nextBeta = Number(existing.beta ?? 1);
      const nextScore = computeBetaLowerBound90(nextAlpha, nextBeta);
      const nextTier = resolveTrustTier(nextAlpha, nextBeta, nextScore);
      const { error } = await db
        .from('cortex_system0_capsules')
        .update({
          alpha: nextAlpha,
          beta: nextBeta,
          trust_score: nextScore,
          trust_tier: nextTier,
          compiled_payload: params.compiledPayload,
          source_model: params.sourceModel,
          last_used_at: nowIso,
          updated_at: nowIso,
          expires_at: expiresAt,
        })
        .eq('id', existing.id);
      return error ? { distilled: false } : { distilled: true, trustTier: nextTier };
    }

    const initAlpha = 2.0;
    const initBeta = 1.0;
    const initScore = computeBetaLowerBound90(initAlpha, initBeta);
    const initTier = resolveTrustTier(initAlpha, initBeta, initScore);

    const { error } = await db.from('cortex_system0_capsules').insert({
      agent_id: params.agentId,
      capsule_kind: params.capsuleKind,
      scope_key: params.scopeKey,
      trust_tier: initTier,
      alpha: initAlpha,
      beta: initBeta,
      trust_score: initScore,
      compiled_payload: params.compiledPayload,
      source_model: params.sourceModel,
      tokens_saved_count: 0,
      last_used_at: nowIso,
      expires_at: expiresAt,
      created_at: nowIso,
      updated_at: nowIso,
    });

    return error ? { distilled: false } : { distilled: true, trustTier: initTier };
  } catch {
    return { distilled: false };
  }
}

/**
 * Lit ou écrit une cellule géographique mutualisée dans `public.cortex_geo_cells_cache`.
 * Permet de partager les appels externes (météo, vigilance, réglementation) entre explorateurs.
 */
export async function lookupOrWriteGeoCellDb<T = Record<string, unknown>>(params: {
  cellKey: string;
  gridLevel: 'macro_region' | 'meso_valley' | 'micro_spot';
  layerKind: string;
  windowBucket: string;
  ttlHours: number;
  payloadToWrite?: T;
}): Promise<{ hit: boolean; payload: T | null }> {
  const db = getServiceSupabase();
  if (!db) return { hit: false, payload: params.payloadToWrite ?? null };

  try {
    const nowIso = new Date().toISOString();
    const { data } = await db
      .from('cortex_geo_cells_cache')
      .select('payload, expires_at')
      .eq('cell_key', params.cellKey)
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (data?.payload) {
      return { hit: true, payload: data.payload as T };
    }

    if (params.payloadToWrite) {
      const expiresAt = new Date(Date.now() + Math.max(1, params.ttlHours) * 3_600_000).toISOString();
      await db.from('cortex_geo_cells_cache').upsert(
        {
          cell_key: params.cellKey,
          grid_level: params.gridLevel,
          layer_kind: params.layerKind,
          window_bucket: params.windowBucket,
          payload: params.payloadToWrite as Record<string, unknown>,
          distinct_users: 1,
          fetched_at: nowIso,
          expires_at: expiresAt,
        },
        { onConflict: 'cell_key' }
      );
    }
    return { hit: false, payload: params.payloadToWrite ?? null };
  } catch {
    return { hit: false, payload: params.payloadToWrite ?? null };
  }
}

export interface CortexLiveDbHealth {
  dbConnected: boolean;
  twinsCount: number;
  capsulesTotal: number;
  capsulesProbation: number;
  capsulesVerified: number;
  capsulesGoldOffline: number;
  capsulesDeprecated: number;
  totalTokensSaved: number;
  geoCachedCells: number;
  proposalsPending: number;
  proposalsApplied: number;
  proposalsIgnored: number;
  acceptanceRatePct: number;
  fetchedAtIso: string;
}

/**
 * Agrège les métriques temps réel de la Tour de Contrôle Admin depuis les 4 tables `cortex_*`.
 */
export async function fetchCortexAdminHealthDb(): Promise<CortexLiveDbHealth> {
  const fallback: CortexLiveDbHealth = {
    dbConnected: false,
    twinsCount: 0,
    capsulesTotal: 0,
    capsulesProbation: 0,
    capsulesVerified: 0,
    capsulesGoldOffline: 0,
    capsulesDeprecated: 0,
    totalTokensSaved: 0,
    geoCachedCells: 0,
    proposalsPending: 0,
    proposalsApplied: 0,
    proposalsIgnored: 0,
    acceptanceRatePct: 0,
    fetchedAtIso: new Date().toISOString(),
  };

  const db = getServiceSupabase();
  if (!db) return fallback;

  try {
    const nowIso = new Date().toISOString();
    const [twinsRes, capsulesRes, geoRes, proposalsRes] = await Promise.all([
      db.from('cortex_explorer_twins').select('user_id', { count: 'exact', head: true }),
      db.from('cortex_system0_capsules').select('trust_tier, tokens_saved_count'),
      db
        .from('cortex_geo_cells_cache')
        .select('cell_key', { count: 'exact', head: true })
        .gt('expires_at', nowIso),
      db.from('cortex_proactive_proposals').select('status'),
    ]);

    const capsules = (capsulesRes.data ?? []) as Array<{ trust_tier?: string; tokens_saved_count?: number }>;
    let capsulesProbation = 0;
    let capsulesVerified = 0;
    let capsulesGoldOffline = 0;
    let capsulesDeprecated = 0;
    let totalTokensSaved = 0;

    for (const c of capsules) {
      totalTokensSaved += Number(c.tokens_saved_count ?? 0);
      if (c.trust_tier === 'probation') capsulesProbation += 1;
      else if (c.trust_tier === 'verified') capsulesVerified += 1;
      else if (c.trust_tier === 'gold_offline') capsulesGoldOffline += 1;
      else if (c.trust_tier === 'deprecated') capsulesDeprecated += 1;
    }

    const proposals = (proposalsRes.data ?? []) as Array<{ status?: string }>;
    let proposalsPending = 0;
    let proposalsApplied = 0;
    let proposalsIgnored = 0;

    for (const p of proposals) {
      if (p.status === 'pending') proposalsPending += 1;
      else if (p.status === 'applied') proposalsApplied += 1;
      else if (p.status === 'ignored') proposalsIgnored += 1;
    }

    const resolved = proposalsApplied + proposalsIgnored;
    const acceptanceRatePct = resolved > 0 ? Math.round((proposalsApplied / resolved) * 100) : 0;

    return {
      dbConnected: true,
      twinsCount: twinsRes.count ?? 0,
      capsulesTotal: capsules.length,
      capsulesProbation,
      capsulesVerified,
      capsulesGoldOffline,
      capsulesDeprecated,
      totalTokensSaved,
      geoCachedCells: geoRes.count ?? 0,
      proposalsPending,
      proposalsApplied,
      proposalsIgnored,
      acceptanceRatePct,
      fetchedAtIso: new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}
