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

    const [sessionsRes, clubsRes, pokedexRes] = await Promise.all([
      db
        .from('hike_sessions')
        .select('distance_km, elevation_gain_m, duration_minutes, source_origin')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40),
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

    const sessions: TwinSessionSample[] = (sessionsRes.data ?? []).map((row) => ({
      sourceOrigin: mapSourceOrigin((row as Record<string, unknown>).source_origin),
      distanceKm: Number((row as Record<string, unknown>).distance_km ?? 0),
      elevationGainM: Number((row as Record<string, unknown>).elevation_gain_m ?? 0),
      durationMin: Number((row as Record<string, unknown>).duration_minutes ?? 0),
    }));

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
      sessions,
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
 * Enregistre les propositions proactives 1-tap dans `public.cortex_proactive_proposals`.
 */
export async function persistProactiveProposalsDb(
  userId: string,
  proposals: readonly ProactiveProposal[]
): Promise<number> {
  const db = getServiceSupabase();
  if (!db || proposals.length === 0) return 0;

  try {
    const rows = proposals.map((p) => ({
      user_id: userId,
      surface: p.surface === 'admin' ? 'hub' : p.surface,
      target_entity_type: p.targetEntityType,
      target_entity_id: p.targetEntityId,
      agent_ids: p.agentIds,
      priority: p.priority,
      headline: p.headline,
      impact_summary: p.impactSummary,
      action_patch: p.actionPatch,
      status: 'pending',
      expires_at: p.expiresAtIso,
    }));

    const { error } = await db.from('cortex_proactive_proposals').insert(rows);
    return error ? 0 : rows.length;
  } catch {
    return 0;
  }
}

/**
 * Met à jour la décision 1-tap (`applied` / `ignored`) dans `cortex_proactive_proposals`
 * et applique la sélection naturelle Bêta-Binomiale dans `cortex_system0_capsules` si liée.
 */
export async function resolveProposalDecisionDb(params: {
  userId: string;
  proposalId: string;
  decision: 'applied' | 'ignored';
  capsuleScopeKey?: string;
}): Promise<{ persisted: boolean; capsuleUpdated: boolean }> {
  const db = getServiceSupabase();
  if (!db) return { persisted: false, capsuleUpdated: false };

  let persisted = false;
  let capsuleUpdated = false;

  try {
    // Mise à jour si proposalId est un UUID Postgres valide
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.proposalId)) {
      const { error } = await db
        .from('cortex_proactive_proposals')
        .update({ status: params.decision, resolved_at: new Date().toISOString() })
        .eq('id', params.proposalId)
        .eq('user_id', params.userId);
      persisted = !error;
    }

    if (params.capsuleScopeKey) {
      const { data: cap } = await db
        .from('cortex_system0_capsules')
        .select('id, alpha, beta')
        .eq('scope_key', params.capsuleScopeKey)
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
 * Exécute la consolidation nocturne 100 % déterministe sur `cortex_system0_capsules` (0 appel LLM).
 */
export async function runNightlySleepDb(): Promise<{
  dbConnected: boolean;
  purgedStaleProbationDb: number;
  expiredProposalsMarked: number;
}> {
  const db = getServiceSupabase();
  if (!db) return { dbConnected: false, purgedStaleProbationDb: 0, expiredProposalsMarked: 0 };

  try {
    const cutoff30d = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const nowIso = new Date().toISOString();

    const { data: purged } = await db
      .from('cortex_system0_capsules')
      .delete()
      .eq('trust_tier', 'probation')
      .lt('last_used_at', cutoff30d)
      .select('id');

    const { data: expired } = await db
      .from('cortex_proactive_proposals')
      .update({ status: 'expired' })
      .eq('status', 'pending')
      .lt('expires_at', nowIso)
      .select('id');

    return {
      dbConnected: true,
      purgedStaleProbationDb: purged?.length ?? 0,
      expiredProposalsMarked: expired?.length ?? 0,
    };
  } catch {
    return { dbConnected: false, purgedStaleProbationDb: 0, expiredProposalsMarked: 0 };
  }
}
